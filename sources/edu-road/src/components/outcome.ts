import type { StageResultStats } from '../types/game';

// Korean object particle: 을 after a final consonant, 를 otherwise
function objectParticle(word: string): string {
  const code = word.charCodeAt(word.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return '를';
  return (code - 0xac00) % 28 === 0 ? '를' : '을';
}

// Title and hint line of a stage outcome, shared by the banner and the full report.
export function describeOutcome(result: StageResultStats): { title: string; line: string } {
  const name = result.failedBuildingName ?? '목적지';
  if (result.isSuccess) return { title: '🎉 성공!', line: '목표 수송 횟수를 채웠어요!' };
  if (result.reason === 'pollution_overflow') {
    return { title: '🌫️ 대기 오염이 너무 심해졌어요', line: '차가 오래 서 있으면 매연이 늘어나요. 막히는 곳을 풀어 볼까요?' };
  }
  if (result.cause === 'unconnected') {
    return { title: `🚧 ${name}까지 가는 길이 없어요`, line: `${name}${objectParticle(name)} 출발지와 같은 색 건물에 길로 이어 주세요.` };
  }
  return { title: '🚨 길이 막혔어요', line: '차가 한곳에 몰렸어요. 길을 하나 더 내거나 회전교차로를 써 볼까요?' };
}
