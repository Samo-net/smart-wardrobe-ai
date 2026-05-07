import requests
from config import HF_API_TOKEN

HF_URL = "https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-xl-base-1.0"
HEADERS = {"Authorization": f"Bearer {HF_API_TOKEN}"}


def generate_outfit_image(occasion: str, items: list) -> bytes:
    """
    items: list of dicts with keys: name, color, category
    Returns PNG image as bytes.
    """
    item_descriptions = ", ".join(
        f"{item.get('color', '')} {item.get('name', item.get('category', ''))}"
        for item in items
    )
    prompt = (
        f"fashion photography, {occasion} outfit, {item_descriptions}, "
        "professional product photo, clean white background, high quality, detailed clothing"
    )
    negative_prompt = "low quality, blurry, distorted, watermark, text, logo, person, face"

    response = requests.post(
        HF_URL,
        headers=HEADERS,
        json={
            "inputs": prompt,
            "parameters": {
                "negative_prompt": negative_prompt,
                "num_inference_steps": 30,
                "guidance_scale": 7.5,
            },
        },
        timeout=120,
    )
    response.raise_for_status()
    return response.content
