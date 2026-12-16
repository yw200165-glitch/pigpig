// 브라우저에 토스페이먼츠 클라이언트 키를 내려준다 (Vercel 서버리스 함수)
// 키 값은 Vercel 환경변수 TOSS_CLIENT_KEY 에 넣는다. 클라이언트 키는 공개돼도 되는 키다.

module.exports = (req, res) => {
  const clientKey = process.env.TOSS_CLIENT_KEY || '';
  res.setHeader('Cache-Control', 'no-store');

  if (!clientKey) {
    return res.status(500).json({ message: '결제 키가 아직 설정되지 않았어요. (TOSS_CLIENT_KEY 없음)' });
  }
  // 실수로 시크릿 키를 넣었을 때 브라우저로 새어 나가지 않게 막는다
  // 결제창 방식이라 'API 개별 연동 키'(test_ck_)만 쓴다. 결제위젯 키(test_gck_)는 맞지 않는다.
  if (!/^(test|live)_ck_/.test(clientKey)) {
    return res.status(500).json({ message: '결제 클라이언트 키 형식이 올바르지 않아요. API 개별 연동 키(test_ck_로 시작)를 넣어 주세요.' });
  }
  return res.status(200).json({ clientKey });
};
