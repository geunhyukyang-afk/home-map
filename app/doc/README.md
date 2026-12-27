등기부등본을 기기 안에서 읽는 도구. deed-ui.js가 처음 쓸 때만 받는다. 파일은 고치지 않은 원본이다.

- pdf.min.mjs, pdf.worker.min.mjs, cmaps, wasm: pdfjs-dist 6.5.438 (legacy, Apache-2.0). cmaps는 한글 것만 둔다.
- tesseract.min.js, worker.min.js: tesseract.js 7.0.0 (Apache-2.0)
- tesseract-core-simd-lstm.wasm.js: tesseract.js-core 7.0.0 (Apache-2.0)
- kor.traineddata.gz: @tesseract.js-data/kor 1.0.0의 4.0.0_best_int (MIT, 학습 자료는 Apache-2.0)
이용 허락 글: LICENSE.txt (Apache-2.0 전문)
