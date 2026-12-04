// Run: node tests/sms.test.js  (all SMS text below is made up). Loads the reader functions straight from new/app.js.
const fs=require("fs"),assert=require("assert");
const L=fs.readFileSync(__dirname+"/../new/app.js","utf8").split("\n");
const start=L.findIndex(l=>l.startsWith("const AR_D=")),end=L.findIndex(l=>l.startsWith("// ?sms=<text>"));
const readSms=new Function(L.slice(start,end).join("\n")+"\nreturn {readSms,smsAd,smsIn,smsDue}")();
const {readSms:rs,smsAd,smsIn,smsDue}=readSms;
const none=[
 ["promo EN (reported bug)","Win 10,000 SAR now! Special offer, join the draw today."],
 ["promo AR","اربح 10,000 ريال! فرصة للفوز بجائزة في مسابقة هذا الشهر"],
];
const real=[
 ["deposit EN","Credit: SAR 2,500.00 deposited to account ending 1234. Balance: SAR 9,100.00"],
 ["deposit AR","إيداع مبلغ 3,000.00 ريال في حسابك رقم 5678. الرصيد 8,000.00"],
 ["purchase","Purchase SAR 45.00 at Test Cafe, card ending 4321. Available balance 500.00"],
];
for(const [n,t] of none){assert.deepStrictEqual(rs(t),[],n);console.log("ok - nothing logged:",n)}
// this reader only logs spending; deposits are recognised as money in (the server log_sms logs them as income) and must not be treated as ads
for(const [n,t] of real.slice(0,2)){assert.strictEqual(smsAd(t),false,n+" is not an ad");assert.strictEqual(smsIn(t),true,n+" is money in");console.log("ok - real deposit kept:",n)}
assert.strictEqual(rs(real[2][1]).length,1,"purchase still logs");console.log("ok - purchase logs");

// 2026-11-29: payment-due reminders are not spending (made-up texts)
const due=[
 ["car due EN","Reminder: your car installment of SAR 1,850.00 is due on 01/12. Please pay before the due date."],
 ["car due AR","تذكير: قسط السيارة بمبلغ 1,850.00 ريال مستحق بتاريخ 01/12، يرجى السداد قبل تاريخ الاستحقاق"],
 ["will be deducted AR","عميلنا العزيز، سيتم خصم مبلغ 1,850.00 ريال قسط التمويل من حسابك بتاريخ 01/12"],
 ["bill due EN","Your credit card payment of SAR 2,300.00 is due on 05/12. Minimum due SAR 115.00"],
];
for(const [n,t] of due){assert.deepStrictEqual(rs(t),[],n);console.log("ok - nothing logged:",n)}
const paid=[
 ["installment paid AR","تم خصم مبلغ 1,850.00 ريال قسط التمويل من حسابك *1234"],
 ["installment paid EN","SAR 1,850.00 has been debited from account *1234 for your car installment"],
];
for(const [n,t] of paid){assert.strictEqual(rs(t).length,1,n);console.log("ok - real payment logs:",n)}

// 2026-12-04 (log_sms v3.12): statement notices are neither money in nor spending; "credit card" is not a money-in word (made-up texts)
const stmt=[
 ["cc e-statement EN","Dear Customer, Your credit card e-statement has been issued. Statement Balance: SAR 20,257.01, Minimum Due: SAR 1,012.85. Card ending 1234"],
 ["cc statement AR","عميلنا العزيز، تم إصدار كشف حساب بطاقتك الائتمانية. الرصيد المستحق: 20,257.01 ريال"],
 ["account e-statement AR","تم إرسال كشف الحساب الإلكتروني لشهر نوفمبر إلى بريدك. الرصيد 5,300 ر.س"],
];
for(const [n,t] of stmt){assert.deepStrictEqual(rs(t),[],n);assert.strictEqual(smsIn(t),false,n+" is not money in");console.log("ok - statement not logged:",n)}
assert.strictEqual(smsIn("Refund of SAR 500 credited to your credit card ending 1234"),true,"refund to a credit card is still money in");
assert.strictEqual(smsIn("Credit card ending 1234 limit updated"),false,"'credit card' alone is not money in");console.log("ok - credit card is not a money-in word");
assert.strictEqual(rs("Purchase SAR 45.00 at Test Cafe, card ending 4321. Statement date 25/12").length,1,"purchase with a statement word still logs");console.log("ok - purchase with statement word logs");
assert.strictEqual(smsIn("Salary of SAR 22,000.00 credited to your account ending 1234. Your e-statement is ready."),true,"salary with e-statement footer is still money in");console.log("ok - salary with statement footer is money in");
