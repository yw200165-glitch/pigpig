// 토스페이먼츠 결제 승인 (Vercel 서버리스 함수)
// 시크릿 키는 코드에 적지 않고 Vercel 환경변수 TOSS_SECRET_KEY 에서 읽는다.
// 금액은 브라우저가 보낸 값을 믿지 않고 서버에 정해 둔 상품 가격과 비교한다.

const PREMIUM_AMOUNT = 4900; // index.html 의 PREMIUM.amount 와 같아야 함
const ORDER_ID_RE = /^premium-[A-Za-z0-9-]{6,56}$/;

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ message: '허용되지 않은 요청이에요.' });
  }

  const secretKey = process.env.TOSS_SECRET_KEY;
  if (!secretKey) {
    return res.status(500).json({ message: '결제 서버 설정이 끝나지 않았어요. (TOSS_SECRET_KEY 없음)' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = null; }
  }
  const { paymentKey, orderId, amount } = body || {};

  if (typeof paymentKey !== 'string' || !paymentKey || paymentKey.length > 200) {
    return res.status(400).json({ message: '결제 정보가 올바르지 않아요.' });
  }
  if (typeof orderId !== 'string' || !ORDER_ID_RE.test(orderId)) {
    return res.status(400).json({ message: '주문 번호가 올바르지 않아요.' });
  }
  if (Number(amount) !== PREMIUM_AMOUNT) {
    return res.status(400).json({ message: '결제 금액이 상품 가격과 달라요.' });
  }

  try {
    const tossRes = await fetch('https://api.tosspayments.com/v1/payments/confirm', {
      method: 'POST',
      headers: {
        Authorization: 'Basic ' + Buffer.from(secretKey + ':').toString('base64'),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ paymentKey, orderId, amount: PREMIUM_AMOUNT }),
    });
    const data = await tossRes.json().catch(() => ({}));

    if (!tossRes.ok) {
      return res.status(tossRes.status >= 500 ? 502 : 400).json({
        code: data.code,
        message: data.message || '결제 승인에 실패했어요.',
      });
    }

    // 브라우저에는 필요한 정보만 돌려준다
    return res.status(200).json({
      orderId: data.orderId,
      orderName: data.orderName,
      status: data.status,
      method: data.method,
      totalAmount: data.totalAmount,
      approvedAt: data.approvedAt,
      receiptUrl: data.receipt && data.receipt.url,
    });
  } catch (e) {
    return res.status(502).json({ message: '결제사 서버와 통신하지 못했어요. 잠시 후 다시 시도해 주세요.' });
  }
};
