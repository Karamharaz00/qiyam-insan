export function paymentParts(data) {
  const total = Math.round(Number(data.amount || 0) * 100);
  const fine = Math.round(Number(data.fineAmount || 0) * 100);
  return {target: (total - fine) / 100, fine: fine / 100};
}
export function moneyEntries(records, byId, warehouseOnly=false) {
  return records.flatMap(row => {
    if(row.kind === 'cash_movement' || row.kind === 'receipt' && ['cash','expense'].includes(row.data.type)) return [row];
    if(row.kind !== 'target_payment' || !(Number(row.data.amount) > 0)) return [];
    const person = byId(row.data.volunteer)?.data.name || 'متطوع';
    const {target,fine}=paymentParts(row.data);
    if(warehouseOnly&&!fine)return [];
    return [{...row,payment:{target:warehouseOnly?0:target,fine},data:{type:'cash',quantity:warehouseOnly?fine:target+fine,date:row.data.date||'',name:person+' · '+(warehouseOnly||!target?'غرامة مدفوعة':fine?'تارجت وغرامة':'دفعة تارجت'),notes:row.data.notes||''}}];
  });
}
export function cashSummary(rows) {
  let target=0, fine=0, donations=0, expenses=0;
  for(const row of rows) {
    const cents=Math.round(Number(row.data.quantity)*100);
    if(row.data.type==='expense') expenses+=cents;
    else if(row.payment){target+=Math.round(row.payment.target*100);fine+=Math.round(row.payment.fine*100)}
    else donations+=cents;
  }
  return {balance:(target+fine+donations-expenses)/100,target:target/100,donations:donations/100,fines:fine/100,expenses:expenses/100};
}
export function moneyStats(rows, stat, money, dashboard=true) {
  const x=cashSummary(rows);
  return '<div class="stats money-split">'+stat(dashboard?'إجمالي رصيد الفريق':'الرصيد بدون التارجت',money(x.balance))+(dashboard?stat('تارجت محصّل',money(x.target)):'')+stat('التبرعات',money(x.donations))+stat('الغرامات المدفوعة',money(x.fines))+stat('المصروف',money(x.expenses))+'</div>';
}
