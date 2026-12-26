"""Serve a local copy using only the Python standard library."""
import argparse
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
import webbrowser


class CalculatorHandler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      '.js':'application/javascript', '.wasm':'application/wasm',
                      '.webp':'image/webp', '.json':'application/json'}

    def send_head(self):
        if any(part.startswith('.') for part in unquote(urlsplit(self.path).path).split('/')):
            self.send_error(404)
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)
        return None

    def log_message(self, fmt, *args):
        if args and isinstance(args[0], int) and args[0] >= 400:
            super().log_message(fmt, *args)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='在本机运行伤害计算器')
    parser.add_argument('--port',type=int,default=8000,help='本地端口，默认 8000')
    parser.add_argument('--open',action='store_true',help='在默认浏览器中打开')
    args=parser.parse_args()
    root=Path(__file__).resolve().parent
    if not (root/'index.html').is_file():
        parser.error('请将整个压缩包解压到同一个文件夹中')
    handler=partial(CalculatorHandler,directory=os.fspath(root))
    try:
        server=ThreadingHTTPServer(('127.0.0.1',args.port),handler)
    except OSError as err:
        parser.error(f'{err}。请试用 --port 8080 指定其他端口')
    with server:
        url='http://127.0.0.1:'+str(server.server_port)+'/'
        print('计算器已在本机启动', url, '  按 Ctrl+C 停止服务',flush=True)
        if args.open:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
