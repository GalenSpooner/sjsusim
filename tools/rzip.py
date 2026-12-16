"""Read single members of a remote zip through HTTP range requests (avoids storing huge asset packs)."""
import zipfile,io,requests
class R(io.RawIOBase):
    def __init__(s,u):
        s.u=u;s.s=requests.Session();s.s.headers['User-Agent']='uw-sim-data-fetch/0.1';s.n=int(s.s.head(u,allow_redirects=True).headers['Content-Length']);s.p=0
    def seekable(s):return True
    def readable(s):return True
    def tell(s):return s.p
    def seek(s,o,w=0):s.p=o if w==0 else s.p+o if w==1 else s.n+o;return s.p
    def readinto(s,b):
        if s.p>=s.n:return 0
        e=min(s.n,s.p+len(b))-1
        d=s.s.get(s.u,headers={'Range':f'bytes={s.p}-{e}'},timeout=120).content
        b[:len(d)]=d;s.p+=len(d);return len(d)
def rzip(u):return zipfile.ZipFile(io.BufferedReader(R(u),1<<20))
