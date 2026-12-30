# Cuts out the workshop's new photos and sets them on the sand studio ground.
FROM python:3.12-slim
RUN pip install --no-cache-dir onnxruntime==1.31.0 numpy==2.4.6 pillow==12.3.0 opencv-python-headless==4.10.0.84
# IS-Net general use (Apache 2.0), the file published with rembg, checked against rembg's own checksum.
RUN python -c "import urllib.request as u, hashlib; p, _ = u.urlretrieve('https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx', '/modele.onnx'); assert hashlib.md5(open(p, 'rb').read()).hexdigest() == 'fc16ebd8b0c10d971d3513d564d01e29'" && chmod a+r /modele.onnx
COPY serveur.py detourer.py /app/
USER nobody
CMD ["python", "-u", "/app/serveur.py"]
