from __future__ import annotations

import base64
import json
from typing import Any, Callable, Optional, Type, TypeVar

from pydantic import BaseModel

from ..config import Settings
from ..schemas import AnalysisMetadata
from .image_utils import ImageInspection

T = TypeVar("T", bound=BaseModel)


class MultimodalLLMService:
    """Unified multimodal LLM router supporting Google Gemini, OpenAI, and demo fallback."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def _active_provider(self, requested_provider: Optional[str] = None) -> str:
        provider = (requested_provider or self.settings.llm_provider or "demo").lower()
        if provider not in {"gemini", "openai", "demo"}:
            return "demo"
        return provider

    def _has_credentials(self, provider: str) -> bool:
        if provider == "gemini":
            return bool(self.settings.gemini_api_key.strip())
        if provider == "openai":
            return bool(self.settings.openai_api_key.strip())
        return True

    def _build_json_instruction(self, schema_model: Type[T]) -> str:
        schema_json = json.dumps(schema_model.model_json_schema(), indent=2)
        return (
            "Respond ONLY with valid JSON conforming strictly to this JSON Schema. "
            "Do not wrap in markdown fences or add commentary.\n"
            f"JSON Schema:\n{schema_json}"
        )

    def _call_gemini(
        self,
        system_prompt: str,
        user_prompt: str,
        schema_model: Type[T],
        image_bytes: Optional[bytes],
        inspection: ImageInspection,
    ) -> dict[str, Any]:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=self.settings.gemini_api_key.strip())
        contents: list[Any] = [user_prompt + "\n\n" + self._build_json_instruction(schema_model)]
        if image_bytes and inspection.valid:
            contents.append(
                types.Part.from_bytes(
                    data=image_bytes,
                    mime_type=inspection.mime_type,
                )
            )

        response = client.models.generate_content(
            model=self.settings.gemini_model,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                response_mime_type="application/json",
                temperature=0.2,
            ),
        )
        raw_text = (response.text or "").strip()
        return json.loads(raw_text)

    def _call_openai(
        self,
        system_prompt: str,
        user_prompt: str,
        schema_model: Type[T],
        image_bytes: Optional[bytes],
        inspection: ImageInspection,
    ) -> dict[str, Any]:
        from openai import OpenAI

        client = OpenAI(api_key=self.settings.openai_api_key.strip())
        user_content: list[dict[str, Any]] = [
            {"type": "text", "text": user_prompt + "\n\n" + self._build_json_instruction(schema_model)}
        ]
        if image_bytes and inspection.valid:
            b64 = base64.b64encode(image_bytes).decode("ascii")
            user_content.append(
                {
                    "type": "image_url",
                    "image_url": {"url": f"data:{inspection.mime_type};base64,{b64}"},
                }
            )

        completion = client.chat.completions.create(
            model=self.settings.openai_model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_content},
            ],
            response_format={"type": "json_object"},
            temperature=0.2,
        )
        raw_text = (completion.choices[0].message.content or "{}").strip()
        return json.loads(raw_text)

    def run_structured(
        self,
        *,
        module: str,
        schema_model: Type[T],
        system_prompt: str,
        user_prompt: str,
        fallback_fn: Callable[[AnalysisMetadata], T],
        image_bytes: Optional[bytes] = None,
        inspection: Optional[ImageInspection] = None,
        image_filename: Optional[str] = None,
        image_url: Optional[str] = None,
        requested_provider: Optional[str] = None,
    ) -> T:
        insp = inspection or ImageInspection(valid=False, quality_status="no_image", notes="No image")
        provider = self._active_provider(requested_provider)
        warnings: list[str] = []

        if provider != "demo" and not self._has_credentials(provider):
            warnings.append(
                f"{provider.upper()} API key not configured; executed deterministic demo analyzer."
            )
            provider = "demo"

        if provider in {"gemini", "openai"}:
            try:
                if provider == "gemini":
                    raw = self._call_gemini(system_prompt, user_prompt, schema_model, image_bytes, insp)
                    mode = "live_gemini"
                    model_used = self.settings.gemini_model
                else:
                    raw = self._call_openai(system_prompt, user_prompt, schema_model, image_bytes, insp)
                    mode = "live_openai"
                    model_used = self.settings.openai_model

                metadata = AnalysisMetadata(
                    module=module,  # type: ignore[arg-type]
                    analysis_mode=mode,  # type: ignore[arg-type]
                    provider_used=provider,
                    model_used=model_used,
                    image_filename=image_filename,
                    image_url=image_url,
                    warnings=warnings,
                )
                raw["metadata"] = metadata.model_dump()
                return schema_model.model_validate(raw)
            except Exception as exc:
                if not self.settings.allow_demo_fallback:
                    raise
                warnings.append(
                    f"{provider.upper()} call failed ({type(exc).__name__}); safely fell back to deterministic analyzer."
                )

        metadata = AnalysisMetadata(
            module=module,  # type: ignore[arg-type]
            analysis_mode="demo_fallback",
            provider_used="demo",
            model_used="deterministic-construction-v1",
            image_filename=image_filename,
            image_url=image_url,
            warnings=warnings,
        )
        return fallback_fn(metadata)
