FROM python:3.12-slim-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends gcc g++ libc6-dev libgomp1 binutils && apt-get clean
RUN python -m pip install --no-cache-dir --only-binary=:all: -q --timeout 100 numpy==2.4.6 triton==3.9.0 && python -m pip install --no-cache-dir --only-binary=:all: -q --timeout 100 --index-url https://download.pytorch.org/whl/cpu torch==2.16.0
ENV HOME=/tmp OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 OMP_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
RUN python -c "import torch,triton,numpy;print(torch.__version__,triton.__version__,numpy.__version__)"
USER 65534:65534
WORKDIR /tmp
