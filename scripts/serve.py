#!/usr/bin/env python3
"""Serves the site for working on it: http://localhost:8000, and the same
on this computer's address in the local network, so a phone on the same
Wi-Fi can open it too.

Unlike a plain `python3 -m http.server`, it tells browsers not to keep
copies of the files, so a reload always shows the latest CSS, JavaScript
and photos.

    python3 scripts/serve.py [port]
"""
import functools
import http.server
import os
import socket
import sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000


class NoCopies(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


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
