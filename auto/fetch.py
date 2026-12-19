# 국토부 아파트 매매 실거래가 받기. 열쇠는 환경변수 DATA_GO_KR_KEY 로만 읽는다.
import json,subprocess,os,sys,time,collections,concurrent.futures as cf
DG=os.environ['DATA_GO_KR_KEY'].strip();C=json.load(open('auto/codes.json'));os.makedirs('auto/x',exist_ok=True);os.makedirs('auto/xv',exist_ok=True)
now=time.gmtime(time.time()+32400);ym=lambda k:time.strftime('%Y%m',time.gmtime(time.mktime((now.tm_year,now.tm_mon-k,15,0,0,0,0,0,0))))
N=int(sys.argv[1]) if len(sys.argv)>1 else 12;MS=[ym(k) for k in range(N)]
# 하루 호출 한도를 넘지 않게: 매시간은 이번 달 아파트만 다시 받고, 하루 한 번(full)은 최근 3달과 빌라까지 다시 받는다
FULL=len(sys.argv)>2 and sys.argv[2]=='full';FRESH=set(MS[:3] if FULL else MS[:1])
URL={'x':'RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade','xv':'RTMSDataSvcRHTrade2/getRTMSDataSvcRHTrade2'}  # 아파트 · 연립다세대
def one(a):
    cd,y,d=a;p=f'auto/{d}/{cd}-{y}.xml'
    if (y not in FRESH or (d=='xv' and y!=MS[0] and not FULL)) and os.path.exists(p):return 'ok'
    for _ in range(3):
        x=subprocess.run(['curl','-s','-m','45','--get','https://apis.data.go.kr/1613000/'+URL[d],'--data-urlencode','serviceKey='+DG,'-d',f'LAWD_CD={cd}','-d',f'DEAL_YMD={y}','-d','numOfRows=1000','-d','pageNo=1'],capture_output=True,text=True).stdout
        if '<resultCode>000' in x:open(p,'w').write(x);return 'ok'
        if 'LIMITED' in x:return 'limit'
        time.sleep(2)
    return 'fail'
with cf.ThreadPoolExecutor(6) as ex:R=list(ex.map(one,[(c,y,'x') for y in MS for c in C]+([(c,y,'xv') for y in MS[:6] for c in C] if FULL else [])))
print(collections.Counter(R))
