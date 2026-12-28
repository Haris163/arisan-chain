import {writeFileSync} from 'node:fs';
import {Account,Keypair,TransactionBuilder,Operation,Asset,Memo,BASE_FEE,Networks} from '@stellar/stellar-sdk';
const MEMBERS=['Andi','Budi','Citra','Dewi','Eko'];
const escrow=Keypair.random();
const keys=Object.fromEntries(MEMBERS.map(m=>[m,Keypair.random()]));
for(const kp of [escrow,...Object.values(keys)]){
  const r=await fetch(`https://friendbot.stellar.org/?addr=${kp.publicKey()}`);
  console.log('fund',kp.publicKey(),r.status);
}
async function seq(pk){const r=await fetch(`https://horizon-testnet.stellar.org/accounts/${pk}`);const d=await r.json();return BigInt(d.sequence);}
const seqs={};
seqs.escrow=await seq(escrow.publicKey());
for(const m of MEMBERS) seqs[m]=await seq(keys[m].publicKey());
const out=[];
function build(fromKp,fromName,toPk,amount,memo){
  const s=seqs[fromName]++;
  const tx=new TransactionBuilder(new Account(fromKp.publicKey(),s.toString()),{fee:BASE_FEE,networkPassphrase:Networks.TESTNET})
    .addOperation(Operation.payment({destination:toPk,asset:Asset.native(),amount:String(amount)}))
    .addMemo(Memo.text(memo)).setTimeout(7200).build();
  tx.sign(fromKp);
  out.push({memo,from:fromName,amount,xdr:tx.toEnvelope().toXDR('base64')});
}
for(let round=1;round<=2;round++){
  for(const m of MEMBERS) build(keys[m],m,escrow.publicKey(),10,`ArisanRT05:R${round}:${m}`);
  const recip=MEMBERS[round-1];
  build(escrow,'escrow',keys[recip].publicKey(),50,`ArisanRT05:R${round}:POT:${recip}`);
}
writeFileSync(new URL('../xdrs.json',import.meta.url),JSON.stringify({escrow:escrow.publicKey(),members:Object.fromEntries(MEMBERS.map(m=>[m,keys[m].publicKey()])),txs:out},null,2));
console.log('built',out.length);
