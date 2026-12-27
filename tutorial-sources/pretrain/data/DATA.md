# Data

`fineweb-edu-sample.jsonl.gz` holds the first 2,000 documents (row groups 0 and 1) of the shard
`sample/10BT/000_00000.parquet` of FineWeb-Edu (Hugging Face, 2024,
https://huggingface.co/datasets/HuggingFaceFW/fineweb-edu), one JSON object per line with the fields
`id`, `url`, `score` and `text`: about 10 million characters and 2.16 million GPT-2 tokens.

FineWeb-Edu is released under the Open Data Commons Attribution License (ODC-By) v1.0, and its use is
also subject to Common Crawl's terms of use, from whose crawls the text comes. This sample is
redistributed under the same terms, with this attribution, so that the series' examples run offline.
