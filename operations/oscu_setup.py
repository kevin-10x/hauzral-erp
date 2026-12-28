"""Local operator helper. Test devices only. No production destination."""
from pathlib import Path
from getpass import getpass
import argparse, http.client, json, os, re
os.umask(0o077)

def request(method,payload):
    conn=http.client.HTTPSConnection('etims-api-sbx.kra.go.ke',timeout=25)
    try:
        conn.request('POST','/etims-api/'+method,json.dumps(payload),{'Content-Type':'application/json','Accept':'application/json'})
        r=conn.getresponse()
        if r.status!=200:raise RuntimeError('Unconfirmed response. Check with KRA before retrying.')
        result=json.loads(r.read())
        if result.get('resultCd')!='000':raise RuntimeError('Unconfirmed response. Check device status with KRA.')
        return result['data']
    finally:conn.close()

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('operation',choices=['initialize','codes','classes','items','purchases','branches'])
    parser.add_argument('output',type=Path)
    parser.add_argument('--since',default='20200101000000')
    args=parser.parse_args()
    if args.output.exists():raise SystemExit('Choose an unused private output path.')
    tin=getpass('Authorized sandbox PIN: ').strip().upper()
    branch=input('Sandbox branch: ').strip()
    if not re.fullmatch('[A-Z][0-9]{9}[A-Z]',tin) or not re.fullmatch('[0-9]{2}',branch):raise SystemExit('Invalid device details')
    payload={'tin':tin,'bhfId':branch}
    if args.operation=='initialize':
        payload['dvcSrlNo']=getpass('Assigned sandbox device serial: ').strip()
        if not payload['dvcSrlNo'] or input('For a new sandbox device only, type INITIALIZE: ')!='INITIALIZE':raise SystemExit('Cancelled')
        method='selectInitOsdcInfo'
    else:
        if not re.fullmatch('[0-9]{14}',args.since):raise SystemExit('Use yyyyMMddHHmmss')
        payload.update(cmcKey=getpass('Sandbox communication key: '),lastReqDt=args.since)
        method={'codes':'selectCodeList','classes':'selectItemClsList','items':'selectItemList','purchases':'selectTrnsPurchaseSalesList','branches':'selectBhfList'}[args.operation]
    with args.output.open('x') as f:
        data=request(method,payload)
        json.dump(data,f,indent=2)
    print('Private sandbox response saved. Keep it out of source control and chat.')
if __name__=='__main__':main()
