import json, subprocess, concurrent.futures as cf
d=json.load(open('data/services.json'))
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"
def chk(s):
    u=s['changeEmailUrl']
    try:
        r=subprocess.run(["curl","-s","-o","/dev/null","-L","--max-time","20","-A",UA,"-H","Accept: text/html","-w","%{http_code} %{url_effective}",u],capture_output=True,text=True,timeout=30)
        return s['id'],u,r.stdout
    except Exception as e:
        return s['id'],u,"ERR "+str(e)
res={}
with cf.ThreadPoolExecutor(12) as ex:
    for i,u,o in ex.map(chk,d['services']):
        res[i]={"url":u,"result":o}
        print(i,"|",o)
json.dump(res,open('scripts/url-check.json','w'),indent=1)
