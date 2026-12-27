// 데이터 파일 목록. 새 데이터 파일을 만들면 여기에 이름을 더합니다.
window.GAME = {};
for (const n of ['player', 'foes', 'waves', 'map', 'look', 'sound', 'teach']) document.write('<script src="data/' + n + '.js"><\/script>');
