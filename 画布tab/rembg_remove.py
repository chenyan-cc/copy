"""Small stdin/stdout adapter around rembg for the portable canvas module."""

import os
import sys
from io import BytesIO
from pathlib import Path

CANVAS_DIR = Path(__file__).resolve().parent
LOCAL_TMP = CANVAS_DIR / ".tmp"
LOCAL_TMP.mkdir(exist_ok=True)

os.environ.setdefault("U2NET_HOME", str(CANVAS_DIR / ".models"))
os.environ.setdefault("TMPDIR", str(LOCAL_TMP))
os.environ.setdefault("TEMP", str(LOCAL_TMP))
os.environ.setdefault("TMP", str(LOCAL_TMP))

import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from rembg import new_session, remove  # noqa: E402

ALLOWED_MODELS = {"birefnet-general-lite"}


def clean_alpha_fringe(image_bytes: bytes) -> bytes:
    image = Image.open(BytesIO(image_bytes)).convert("RGBA")
    pixels = np.array(image).astype(np.float32)
    alpha = pixels[:, :, 3]
    soft_edge = (alpha > 0) & (alpha < 255)

    if np.any(soft_edge):
        scale = np.zeros_like(alpha)
        scale[soft_edge] = 255.0 / np.maximum(alpha[soft_edge], 1.0)
        pixels[:, :, :3] = np.where(
            soft_edge[:, :, None],
            np.minimum(255.0, pixels[:, :, :3] * scale[:, :, None]),
            pixels[:, :, :3],
        )

    pixels[alpha < 8, 3] = 0

    output = BytesIO()
    Image.fromarray(np.clip(pixels, 0, 255).astype(np.uint8)).save(output, format="PNG")
    return output.getvalue()


def main() -> None:
    model = sys.argv[1] if len(sys.argv) > 1 else "birefnet-general-lite"
    if model not in ALLOWED_MODELS:
        raise ValueError(f"不支持的 rembg 模型：{model}")

    source = sys.stdin.buffer.read()
    if not source:
        raise ValueError("没有收到图片数据")
    result = remove(
        source,
        session=new_session(model, providers=["CPUExecutionProvider"]),
    )
    sys.stdout.buffer.write(clean_alpha_fringe(result))


if __name__ == "__main__":
    main()
