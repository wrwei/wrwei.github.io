# Ran Wei's website and tutorials

The [website](https://wrwei.github.io/) uses MkDocs Material. The
[tutorial directory](https://wrwei.github.io/tutorials/) links to courses in English and Simplified Chinese.

## Building the website

Install the Python dependencies in a virtual environment and run the site locally.

```sh
python -m pip install -r requirements.txt
python -m mkdocs serve
```

The site reads published tutorials from `docs/tutorials/`. To change a generated lesson,
edit its source under `tutorial-sources/` and follow the build instructions for that series.
Run `python -m mkdocs build --strict` to check the assembled site.

## Licensing

The Work covered by the [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE) is the original
software code in this repository for which Ran Wei holds the rights, except where a separate
licence applies. This includes the site scripts, tutorial builders and original example programs.
The licence grants MIT-style permissions subject to the exclusion and redistribution conditions
in sections 1 and 2. See the [version 1.0 text and rationale](https://github.com/the-shop/mitnc/tree/v1.0).

Tutorial prose, illustrations, photographs, publications and other non-code materials are outside
this code licence. Existing notices, including [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
where indicated, continue to apply. Third-party software, fonts and other assets retain their
respective licences.

Run `python tutorial-sources/check_code_archives.py` to verify that each published tutorial
code archive carries the same licence as the repository.
