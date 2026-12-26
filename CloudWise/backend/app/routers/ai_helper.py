"""Optional card-free AI bonus: plain-English workload parser -> structured form JSON."""

from __future__ import annotations

import json
import re
from fastapi import APIRouter
import httpx

from app.config import HF_API_TOKEN, HF_MODEL_ID
from app.models.schemas import ParsePromptRequest, ParsePromptResponse, WorkloadInput
from app.system_params import get_config

router = APIRouter(prefix="/api/ai", tags=["Optional AI Bonus"])


def _rule_nlp_parse(text: str) -> WorkloadInput:
    """Deterministic zero-cost natural-language parser (works without any API key or card)."""
    lower = text.lower()
    templates = get_config()["traffic_templates"]

    # Pick closest template
    if any(k in lower for k in ("food", "delivery", "swiggy", "zomato", "restaurant", "order")):
        tpl = templates["food_delivery"]
    elif any(k in lower for k in ("result", "exam", "admission", "spike", "flash", "sale")):
        tpl = templates["exam_results"]
    elif any(k in lower for k in ("erp", "college", "campus", "university", "abes", "student", "lms", "attendance")):
        tpl = templates["college_erp"]
    elif any(k in lower for k in ("steady", "24/7", "constant", "api", "global")):
        tpl = templates["steady_api"]
    else:
        tpl = templates["saas_startup"]

    users = tpl["default_users"]
    m_users = re.search(r"(\d[\d,]*)\s*(?:users?|students?|customers?|people|employees?|seats?)", lower)
    if m_users:
        users = max(1, int(m_users.group(1).replace(",", "")))

    storage_gb = float(tpl["default_storage_gb"])
    m_storage = re.search(r"(\d+(?:\.\d+)?)\s*(tb|gb)\s*(?:of\s*)?(?:storage|disk|db|database|files?|videos?)?", lower)
    if m_storage:
        val = float(m_storage.group(1))
        storage_gb = val * 1024 if m_storage.group(2) == "tb" else val

    data_out_gb = float(tpl["default_data_out_gb"])
    m_out = re.search(r"(\d+(?:\.\d+)?)\s*(tb|gb)\s*(?:egress|transfer|bandwidth|data[- ]?out|outbound)", lower)
    if m_out:
        val = float(m_out.group(1))
        data_out_gb = val * 1024 if m_out.group(2) == "tb" else val

    # Scale curve if explicit peak req/s mentioned
    curve = list(tpl["curve"])
    m_rps = re.search(r"(\d+(?:\.\d+)?)\s*(?:req/s|rps|requests?\s*(?:per|/)\s*s(?:ec)?)", lower)
    if m_rps:
        target_peak = max(10.0, float(m_rps.group(1)))
        cur_peak = max(curve) or 1.0
        scale = target_peak / cur_peak
        curve = [round(max(1.0, v * scale), 1) for v in curve]

    os_control = any(
        k in lower for k in ("root", "os-level", "os level", "custom os", "kernel", "legacy", "ssh", "docker host", "linux control")
    )
    data_on_campus = any(
        k in lower for k in ("on campus", "on-campus", "stay on campus", "private data", "sensitive", "local server", "residency", "must stay")
    )
    shared_consortium = any(
        k in lower for k in ("consortium", "multiple colleges", "inter-college", "shared university", "community cloud")
    )

    name = text.strip()[:48].rstrip(".,;:")
    if len(text.strip()) > 48:
        name = name.rsplit(" ", 1)[0] + "..."

    return WorkloadInput(
        name=name or tpl["name"],
        template_id=tpl["id"],
        users=users,
        traffic_curve=curve,
        storage_gb=round(storage_gb, 1),
        data_out_gb=round(data_out_gb, 1),
        os_control_needed=os_control,
        data_on_campus=data_on_campus,
        shared_consortium=shared_consortium,
    )


@router.post(
    "/parse-workload",
    response_model=ParsePromptResponse,
    summary="Parse plain-English workload description into CloudWise form fields (card-free)",
)
def parse_workload_prompt(req: ParsePromptRequest) -> ParsePromptResponse:
    # Optional free Hugging Face call when HF_API_TOKEN is supplied in environment
    if HF_API_TOKEN:
        try:
            prompt = (
                "Extract JSON with keys: name, users (int), storage_gb (number), data_out_gb (number), "
                "os_control_needed (bool), data_on_campus (bool), shared_consortium (bool), "
                "template_id (one of college_erp, food_delivery, saas_startup, exam_results, steady_api). "
                f"Respond with JSON only for: {req.description}"
            )
            resp = httpx.post(
                f"https://api-inference.huggingface.co/models/{HF_MODEL_ID}",
                headers={"Authorization": f"Bearer {HF_API_TOKEN}"},
                json={"inputs": prompt, "parameters": {"max_new_tokens": 220}},
                timeout=8.0,
            )
            if resp.status_code == 200:
                raw_text = str(resp.json())
                m = re.search(r"\{[^{}]+\}", raw_text)
                if m:
                    parsed = json.loads(m.group(0))
                    tpl_id = parsed.get("template_id", "college_erp")
                    templates = get_config()["traffic_templates"]
                    tpl = templates.get(tpl_id, templates["college_erp"])
                    workload = WorkloadInput(
                        name=str(parsed.get("name", tpl["name"]))[:90],
                        template_id=tpl["id"],
                        users=max(1, int(parsed.get("users", tpl["default_users"]))),
                        traffic_curve=list(tpl["curve"]),
                        storage_gb=max(0.0, float(parsed.get("storage_gb", tpl["default_storage_gb"]))),
                        data_out_gb=max(0.0, float(parsed.get("data_out_gb", tpl["default_data_out_gb"]))),
                        os_control_needed=bool(parsed.get("os_control_needed", False)),
                        data_on_campus=bool(parsed.get("data_on_campus", False)),
                        shared_consortium=bool(parsed.get("shared_consortium", False)),
                    )
                    return ParsePromptResponse(
                        source="huggingface",
                        confidence_note=f"Parsed via free Hugging Face model ({HF_MODEL_ID}). Review values before estimating.",
                        workload=workload,
                    )
        except Exception:
            pass

    workload = _rule_nlp_parse(req.description)
    return ParsePromptResponse(
        source="rule_nlp",
        confidence_note="Parsed locally using zero-cost keyword & unit extraction (no API key or card needed). Adjust any slider or hour below.",
        workload=workload,
    )
