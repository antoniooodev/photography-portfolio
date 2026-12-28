#!/usr/bin/env python3
"""Serves the site for working on it: http://localhost:8000, and the same
on this computer's address in the local network, so a phone on the same
Wi-Fi can open it too.

Unlike a plain `python3 -m http.server`, it tells browsers not to keep
copies of the files, so a reload always shows the latest CSS, JavaScript
and photos; and it sends the part of a file that is asked for, without which
Safari plays no video.

    python3 scripts/serve.py [port]
"""
import functools
import http.server
import io
import os
import re
import socket
import sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000


class NoCopies(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_head(self):
        path = self.translate_path(self.path)
        asked = re.fullmatch(r"bytes=(\d*)-(\d*)", self.headers.get("Range", ""))
        if not asked or not any(asked.groups()) or not os.path.isfile(path):
            return super().send_head()
        size = os.path.getsize(path)
        first, last = asked.groups()
        if first:
            start, end = int(first), min(int(last or size), size - 1)
        else:
            start, end = max(size - int(last), 0), size - 1
        if start > end:
            self.send_error(416)
            return None
        with open(path, "rb") as file:
            file.seek(start)
            part = file.read(end - start + 1)
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Content-Range", "bytes %d-%d/%d" % (start, end, size))
        self.send_header("Content-Length", str(len(part)))
        self.end_headers()
        return io.BytesIO(part)


class Server(http.server.ThreadingHTTPServer):
    # A page asks for dozens of photos at once: with the default queue of 5
    # some connections are refused and the photos go missing.
    request_queue_size = 128


def network_address():
    # Connecting a UDP socket sends nothing; it only picks the interface.
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
        try:
            probe.connect(("10.255.255.255", 1))
            return probe.getsockname()[0]
        except OSError:
            return None


handler = functools.partial(NoCopies, directory=ROOT)
with Server(("", PORT), handler) as server:
    print("Serving the site (Ctrl+C to stop):")
    print("  this computer:  http://localhost:%d" % PORT)
    address = network_address()
    if address:
        print("  same network:   http://%s:%d" % (address, PORT))
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
