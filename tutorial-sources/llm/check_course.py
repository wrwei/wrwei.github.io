"""Verify both editions and run the published NumPy archive from a trusted build."""
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "artificial-intelligence"))
from check_numpy import check

# Translate only the prose inside these TeX labels. Keep all other notation exact.
LABELS = {
    rf"\text{{{cn}}}": rf"\text{{{en}}}" for cn, en in (
        ("文本", "text"), ("字节数", "bytes"),
        ("每词元比特数", "bits per token"), ("每字节词元数", "tokens per byte"),
        ("句子", "sentence"), ("长度", "length"), ("删除的垃圾", "junk removed"),
        ("删除的全部", "removed"), ("全部垃圾", "junk"), ("权重", "weight"),
        ("训练词元数", "training tokens"), ("来源中的词元数", "tokens in the source"),
        ("峰值", "peak"), ("提示词", "prompt"), ("行", "rows"), ("列", "columns"),
        ("扇入", "fan-in"), ("步", "steps"), ("个词元", "tokens"),
        ("GPU 小时数", "GPU-hours"), ("个元素", "numbers"),
    )
}


if __name__ == "__main__":
    site = Path(sys.argv[1] if len(sys.argv) > 1 else "site")
    check(site.resolve(), HERE, {i: 3 for i in range(1, 21)}, LABELS)
