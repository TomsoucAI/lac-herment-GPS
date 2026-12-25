"""End-to-end check in Chrome with made-up roads and a fake GPS.
Setup, once: python -m pip install playwright==1.66.1   (plus Google Chrome; no "playwright install" needed)
Run: python test/browser.py [screenshot folder, default: the temp folder of the system]"""
import json, math, os, re, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT=sys.argv[1] if len(sys.argv)>1 else tempfile.gettempdir()
K=111195*math.cos(math.radians(50))
P=lambda x,y:(50+y/111195,-68+x/K)  # made-up grid, far from the real route
main=[(0,0),(40,300),(0,600),(-30,900),(0,1200)]; east=[(0,1200),(300,1260),(600,1200),(1000,1300),(1500,1250)]
stray=[(0,1200),(-60,1600),(-40,2200)]; side=[(-900,500),(-500,560),(0,600)]
trk=main+east[1:]
gpx='<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1">'+''.join('<wpt lat="%f" lon="%f"><name>%s</name></wpt>'%(*P(*p),n) for n,p in[("Entrance",(0,0)),("Km 1.2 turn RIGHT",(0,1200))])+'<trk><trkseg>'+''.join('<trkpt lat="%f" lon="%f"/>'%P(*p) for p in trk)+'</trkseg></trk></gpx>'
ids={}; nid=lambda p:ids.setdefault(p,len(ids)+1)
way=lambda i,pts,**t:dict(type="way",id=i,tags=t,nodes=[nid(p) for p in pts],geometry=[dict(lat=P(*p)[0],lon=P(*p)[1]) for p in pts])
lake=[(1450,1300),(1700,1350),(1800,1600),(1500,1700),(1350,1500),(1450,1300)]
over=dict(elements=[way(1,main,highway="unclassified",name="Chemin Test"),way(2,east,highway="track"),way(3,stray,highway="track"),way(4,side,highway="track"),way(5,lake,natural="water",name="Lac Test")])
app_pts=[(-200,-3000),(0,-1500),(0,0)]
osrm=dict(code="Ok",routes=[dict(distance=3020,duration=200,geometry=dict(coordinates=[P(*p)[::-1] for p in app_pts]),legs=[dict(steps=[dict(distance=1513,name="",maneuver=dict(type="depart")),dict(distance=1500,name="Route Test",maneuver=dict(type="turn",modifier="left")),dict(distance=0,name="",maneuver=dict(type="arrive"))])])])
srv=subprocess.Popen([sys.executable,"-m","http.server","8123","--bind","127.0.0.1","-d",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
ok=lambda n,c:(print("ok  " if c else "FAIL",n),fails.append(n) if not c else None); fails=[]; errs=[]
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(channel="chrome",args=["--no-sandbox"])
    c=b.new_context(viewport=dict(width=412,height=915),device_scale_factor=2,has_touch=True,is_mobile=True,permissions=["geolocation"],geolocation=dict(latitude=P(-200,-3000)[0],longitude=P(-200,-3000)[1],accuracy=5))
    cors={"access-control-allow-origin":"*"}
    c.route("**/api/interpreter",lambda r:r.fulfill(json=over,headers=cors)); c.route("**/router.project-osrm.org/**",lambda r:r.fulfill(json=osrm,headers=cors))
    g=c.new_page(); g.on("pageerror",lambda e:errs.append(str(e))); g.goto("http://localhost:8123/"); g.wait_for_timeout(800)
    g.screenshot(path=OUT+"/1-empty.png")
    g.set_input_files("#file",files=[dict(name="r.gpx",mimeType="application/octet-stream",buffer=gpx.encode())]); g.wait_for_selector("#rRoute.ok")
    g.click("#bMap"); g.wait_for_selector("#rMap.ok"); g.click("#bApp"); g.wait_for_selector("#rApp.ok"); g.click("#bGps"); g.wait_for_selector("#rGps.ok"); g.wait_for_selector("#rOff.ok")
    g.screenshot(path=OUT+"/2-ready.png"); ok("everything saved","Tout est sur ce téléphone" in g.inner_text("#ready"))
    ok("no recorded drive, no export",g.is_disabled("#bTrail"))
    old=[[*P(0,20*i),1767614940000+i*2000] for i in range(3)]  # a recording as the app of today saves it
    g.evaluate("t=>save('trail',t)",old)
    c.set_offline(True); srv.terminate(); srv.wait(); g.reload(); g.wait_for_selector("#rMap.ok"); ok("reopens with no network and no server",g.locator(".row.ok").count()>=4)
    def at(x,y,n=1,wait=1100):
      for i in range(n):
        p=P(x+i*.3,y); c.set_geolocation(dict(latitude=p[0],longitude=p[1],accuracy=5)); g.wait_for_timeout(wait)
    def export():
      with g.expect_download() as d: g.click("#bTrail")
      ok("export file name",d.value.suggested_filename=="mon-trajet.gpx")
      with open(d.value.path(),encoding="utf-8") as f: x=f.read()
      return [(re.search("<name>(.*?)</name>",k)[1],[(float(a),float(o),z) for a,o,z in re.findall('lat="(.*?)" lon="(.*?)"><time>(.*?)</time>',k)]) for k in x.split("<trk>")[1:]]
    txt=lambda:g.inner_text("#cue").replace("\n"," | ")
    at(-200,-3000); g.click("#bGo"); g.wait_for_timeout(1500); ok("starts on the saved approach: "+txt(),"Tourne à gauche sur Route Test" in txt())
    at(0,-100); ok("hands over to the forest route: "+txt(),"1,3 km" in txt() and "Tourne à droite" in txt())
    at(-15,1050); g.wait_for_timeout(1500); g.screenshot(path=OUT+"/3-turn.png"); ok("counts down: "+txt(),"150 m" in txt())
    at(-60,1600,1); at(-50,1900,5); g.wait_for_timeout(9000); at(-49,1901,3); g.screenshot(path=OUT+"/4-reroute.png"); ok("missed turn, offline reroute: "+txt(),"gauche" in txt().lower() and g.evaluate("S.offCount")==0)
    at(1499,1250,2); at(1500,1250,2); ok("arrival: "+txt(),"Arrivée au lac" in txt())
    g.click("#bSos"); g.screenshot(path=OUT+"/5-coords.png"); ok("coordinates","50.01" in g.inner_text("#sosC")); g.click("#bSosX"); g.click("#bEnd")
    at(-700,530); g.click("#bGo"); g.wait_for_timeout(1500); ok("cold start on a side road, offline: "+txt(),"Tourne à gauche" in txt()); g.click("#bEnd")
    at(1500,1250); g.click("#bBack"); g.wait_for_timeout(1500); ok("drive back out: "+txt(),"Tourne à gauche" in txt()); at(1000,1300); g.click("#bEnd")
    before=export(); g.click("#bTheme"); g.click("#bSim"); g.wait_for_timeout(18000); g.screenshot(path=OUT+"/6-night.png"); ok("preview: "+txt(),g.evaluate("S.d")>800)
    g.click("#bEnd"); ok("the preview adds no recorded drive and removes none",export()==before)
    g.reload(); g.wait_for_selector("#rMap.ok"); drives=export(); names=[n for n,_ in drives]
    ok("the exported file holds each drive after a reload, offline: "+str([(n,len(p)) for n,p in drives]),len(drives)==3 and drives[0][1]==[(a,o,time.strftime("%Y-%m-%dT%H:%M:%S.000Z",time.gmtime(t/1000))) for a,o,t in old]
      and all(re.fullmatch(r"\d{4}-\d\d-\d\d \d\d:\d\d",n) for n in names) and [p[0][2] for _,p in drives]==sorted(p[0][2] for _,p in drives) and all(len(p)>1 for _,p in drives))
    g.evaluate("()=>{const put=IDBObjectStore.prototype.put; IDBObjectStore.prototype.put=function(...a){const r=put.apply(this,a); this.transaction.abort(); return r;}}")  # a phone that cannot save
    g.click("#bGo"); g.wait_for_timeout(1500); ok("guidance starts when the save fails: "+txt(),"chalet" in txt()); g.click("#bEnd"); ok("a failed save loses no recorded drive in this run",export()==drives)
    g.reload(); g.wait_for_selector("#rMap.ok"); g.click("#bGo"); g.wait_for_timeout(500); g.reload(); g.wait_for_selector("#rMap.ok")
    ok("the app closes just after a start: each recorded drive is there once",export()==drives)
    ok("no page errors "+str(errs),not errs); b.close()
finally: srv.poll() is None and srv.terminate()
sys.exit(bool(fails))
