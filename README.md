# AI Concepts

[기술정보](https://fogfog2.github.io/ai-concepts/#library)에서 주제·태그·영상 여부로 문서를 찾습니다. [직접 실험](https://fogfog2.github.io/ai-concepts/#labs)에서는 계산기나 실험 데이터가 있는 문서만 볼 수 있습니다.

2026-12-12 검토본은 9단계 111편입니다. 현재 편수는 [카탈로그](data/artifacts.json)에서 집계해 기술정보 화면에 표시합니다.

## 콘텐츠

- [WSP 리서치 허브](wsp.html)에서 연구 여섯 분야를 비교하고 논문을 저장하거나 가중치 편집 프롬프트를 작성합니다. 갱신 절차는 ai-daily-routine의 wsp/README.md에 있습니다.

- [AI 소식](index.html)에서 게시 날짜와 출처를 확인합니다.
- [모델 벤치마크](benchmarks.html)에서 공개 점수와 추론 설정, 비용을 비교합니다.
- 문서의 입문·실무·심화 버튼은 같은 본문에서 추천하는 절로 안내합니다. 심화에서 참고문헌으로 이동할 수 있습니다.
- [유사도](docs/similarity-threshold.html#lab), [양자화](docs/ondevice-quantization.html#lab), [NMS](docs/nms.html#lab), [LoRA](docs/lora.html#lab), [Attention](docs/transformer.html#lab), [증류](docs/knowledge-distillation.html#lab), [PCA](docs/principal-component-analysis.html#lab), [모델 병합](docs/model-merging.html#lab) 실험은 브라우저에서 계산합니다.

## 구조

```text
index.html / style.css / ai.js           첫 화면과 개념 지도
benchmarks.html / benchmarks.css / js    에이전트 벤치마크
docs-nav.css / docs-nav.js               문서 공통 탐색
data/artifacts.json                      문서 목록
data/news.json                           최근 소식
data/recommendation.json                 오늘의 추천
data/benchmarks.json                     공개 평가 결과
docs/<slug>.html                         기술 문서
```

데이터 파일과 기술 문서는 [ai-daily-routine](https://github.com/fogfog2/ai-daily-routine)의 카탈로그·생성기·뉴스 아카이브에서 만들어집니다. 다음 동기화에서 덮어써지므로 생성된 JSON이나 HTML은 직접 편집하지 않습니다. UI 파일은 이 저장소에서 관리합니다.

로컬 확인은 이 폴더에서 `python -m http.server 8765`를 실행한 뒤 `http://localhost:8765/`를 열면 됩니다.
