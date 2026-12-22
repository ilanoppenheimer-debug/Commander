// Golden de la SESIÓN ACTIVA (frente 1 del rediseño: refactor de ActiveSession.jsx sin cambio de comportamiento).
// Capturado sobre main (e332977) ANTES de tocar el componente, con tests/activeSessionGolden.test.js + tests/helpers/activeSessionHarness.js.
// Por estado: html / portals (huellas sha256 del HTML), store (la sesión, legible), events (iron-cmdr:start-rest-timer), toasts, calls, vibrate, timers.
// `store`: el primer estado de cada secuencia lleva la sesión completa; los siguientes, solo lo que cambió (changed / order / session). Ids sin el milisegundo
// (s = serie del import, x = ejercicio del import). El refactor debe dejar este archivo en 0 líneas de diff. Para ver qué cambió: GOLDEN_RAW=/ruta/raw.json npx vitest run tests/activeSessionGolden.test.js
// y GOLDEN_DUMP=/ruta/dump.json para volcar los estados actuales. No se regenera sin revisar cada diferencia contra main.
export default {
 "inicial_vacia": {
  "html": "sha256:b23a4480fe490cc1fb06d85d94f1992aa7a03884874824ea9c3ca9c3f4222292:1230",
  "store": {"id":"session","name":"Entrenamiento Libre","routineId":null,"start":"+0s","phase":[],"exercises":[]},
  "vibrate": 0,
  "dexie": "igual al store"
 },
 "inicial_importada": {
  "html": "sha256:1d5f47e07189e0a4ca7d878db2fdd70af483a1cc95f0754275137f580e839faa:88936",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0,
  "dexie": "igual al store"
 },
 "objetivo_pb_abierto": {
  "html": "sha256:70aa78488c1ae7169c4e7d3d8641515a14fe4b6f629855bfc5b264908a2135b4:89384",
  "store": {},
  "vibrate": 0
 },
 "objetivo_ka_abierto": {
  "html": "sha256:571eb182daf8c3235a7c28f978b174d4f0850a5c29b12020f8f6dce57cb93aa5:89708",
  "store": {},
  "vibrate": 0
 },
 "coach_pb_abierto": {
  "html": "sha256:1618f8a5628d3052cd6eff4860bd7062e3bc1b05f6e5dc0e45af9948d721bba4:90003",
  "store": {},
  "vibrate": 0
 },
 "plan_del_coach_abierto": {
  "html": "sha256:351538bb3d3fb7e843d2f7a22a7b25b515181bfc5c84acd99e3faccddd905923:90170",
  "store": {},
  "vibrate": 0
 },
 "completar_normal": {
  "html": "sha256:7e0fcfcd8a71803f884a18f51dee3f38ab1c3ab290b01294e8c58f50c20e7aeb:88926",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 ✓ plan","s1 normal 12.5×5 @7 · plan"]}]},
  "events": [{"seconds":120,"exerciseName":"Dominadas","next":"Dominadas · serie 2"}],
  "vibrate": 1
 },
 "completar_superset_no_ultimo": {
  "html": "sha256:71efd50b4167991df0becc15515a60f117496cb3d0c5a2ab1bfe7057fc82c193:88889",
  "store": {"changed":[{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× @7 ✓ plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]}]},
  "vibrate": 1
 },
 "completar_superset_medio": {
  "html": "sha256:ec951b1feb51dc53e9324011af5d5fa5aafd95cd0a6d8c07bd23a370fb7fc86f:88879",
  "store": {"changed":[{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 ✓ plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]}]},
  "vibrate": 1
 },
 "completar_superset_ultimo": {
  "html": "sha256:c5a09c084d7761d4149f0b35eb59cb865b2c88a951fc31494f869a6ff4ee35f9:88869",
  "store": {"changed":[{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 ✓ plan","s1 normal 5×12 @8 · plan"]}]},
  "events": [{"seconds":120,"exerciseName":"Laterales en Polea","next":"Extensión Tríceps Katana · serie 2"}],
  "vibrate": 1
 },
 "desmarcar": {
  "html": "sha256:63d5600142db0b9fc32c067ebe4636116b3e8898f95de067c175fd987252e37f:88879",
  "store": {"changed":[{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0
 },
 "completar_por_tiempo": {
  "html": "sha256:fbc2a560947a8f2e675c369865d8d0dd758b3c545614445500be9adc28737022:88901",
  "store": {"changed":[{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × ✓ obj36s plan","s1 normal × · obj36s plan"]}]},
  "events": [{"seconds":120,"exerciseName":"Plancha","next":"Plancha · serie 2"}],
  "vibrate": 1
 },
 "completar_top_con_placeholder": {
  "html": "sha256:d5a96216e987ead75bdc4694181bdb36b29b442059402a88c8c543cc0d328a4a:88891",
  "store": {"changed":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 ✓ plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]}]},
  "events": [{"seconds":120,"exerciseName":"Press Banca","next":"Press Banca · serie 2"}],
  "vibrate": 1
 },
 "doble_toque_mismo_tick": {
  "html": "sha256:aa8faa9f5a1a14e00b377a12e5050d8d5d434d3a8812895893662cb551922635:88844",
  "store": {"changed":[{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× @7 ✓ plan","s1 normal 18.25× · plan","s2 normal 18.25× @7 ✓ plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 ✓ plan","s1 normal 5×12 @8 ✓ plan"]}]},
  "events": [{"seconds":120,"exerciseName":"Laterales en Polea","next":"Extensión Tríceps Katana · serie 3"}],
  "vibrate": 2
 },
 "hold_corriendo_normal": {
  "html": "sha256:7e0fcfcd8a71803f884a18f51dee3f38ab1c3ab290b01294e8c58f50c20e7aeb:88926",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 ✓ plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 1,
  "timers": ["ironcmdr_timedset_timer_ghost_0"]
 },
 "hold_corriendo_por_tiempo": {
  "html": "sha256:e1f32651a038f7ffd7e7c80c473281e8724aa68c772c92d84f22bad61f53ceeb:88948",
  "store": {"changed":[{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × ✓ obj36s plan","s1 normal × · obj36s plan"]}]},
  "vibrate": 1,
  "timers": ["ironcmdr_timedset_timer_ghost_0"]
 },
 "hold_corriendo_ultimo_superset": {
  "html": "sha256:7bf5fa56bbde8c8d2df58c03320e7a1523161865e8c5653a915949ff9f74fad2:88938",
  "store": {"changed":[{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 ✓ plan","s1 normal 5×12 @8 · plan"]}]},
  "vibrate": 1,
  "timers": ["ironcmdr_timedset_timer_ghost_0"]
 },
 "hold_detenido_normal": {
  "html": "sha256:cd7bf13bf00fe7a24e9dc6ae4a430e36364989ec83b7b8c16591ad4f7eb9f18f:88928",
  "store": {"changed":[{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 ✓ plan","s1 normal 12.5×5 @7 ✓ plan"]}]},
  "events": [{"seconds":120,"exerciseName":"Dominadas","next":null}],
  "vibrate": 1,
  "timers": ["ironcmdr_timedset_timer_ghost_0"]
 },
 "hold_detenido_por_tiempo": {
  "html": "sha256:49838384e1791c651fe58f5b8bf35ecc6f1f762d0497c859ddbd1a33e0e03f68:88950",
  "store": {"changed":[{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × ✓ obj36s plan","s1 normal × ✓ obj36s plan"]}]},
  "events": [{"seconds":120,"exerciseName":"Plancha","next":"Dominadas · serie 1"}],
  "vibrate": 1,
  "timers": ["ironcmdr_timedset_timer_ghost_0"]
 },
 "timed_superset_encadenado": {
  "html": "sha256:44fd9e2a5016e3b041a0039c219c67a5aa3dc8bd036e53fb023ea6dd0494b62c:89971",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","ss":"ss","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","ss":"ss","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0
 },
 "timed_superset_no_ultimo": {
  "html": "sha256:ebb789fb3eeed5f05b5b52dc85de421218051d3ac764979d27843c3615c70a97:89993",
  "store": {"changed":[{"id":"x4","name":"Plancha","eq":"bodyweight","ss":"ss","rest":120,"plan":2,"sets":["s0 normal × ✓ obj36s plan","s1 normal × · obj36s plan"]}]},
  "vibrate": 1
 },
 "timed_superset_ultimo": {
  "html": "sha256:fba4c584bb8a2beff1e9fb472a5c192119e4bfb1e79ef53edef15ad1c3bc7b96:89983",
  "store": {"changed":[{"id":"x5","name":"Dominadas","eq":"bodyweight","ss":"ss","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 ✓ plan","s1 normal 12.5×5 @7 · plan"]}]},
  "events": [{"seconds":120,"exerciseName":"Dominadas","next":"Plancha · serie 2"}],
  "vibrate": 1
 },
 "timed_ultimo_superset_armado": {
  "html": "sha256:c94825316c63b2bbd74c5dc23174347aaee2962948f8565e825803844938743f:89971",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","ss":"ss","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","ss":"ss","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]}]},
  "vibrate": 0
 },
 "timed_ultimo_doble_toque_mismo_tick": {
  "html": "sha256:02749e495487186868a0a60432b77294a4ff169960ff52fae87cd87eeffd3459:89983",
  "store": {"changed":[{"id":"x5","name":"Dominadas","eq":"bodyweight","ss":"ss","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 ✓ plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","ss":"ss","rest":120,"plan":2,"sets":["s0 normal × ✓ obj36s plan","s1 normal × · obj36s plan"]}]},
  "events": [{"seconds":120,"exerciseName":"Plancha","next":"Dominadas · serie 2"}],
  "vibrate": 2
 },
 "backoff_inicial": {
  "html": "sha256:1d5f47e07189e0a4ca7d878db2fdd70af483a1cc95f0754275137f580e839faa:88936",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0
 },
 "backoff_teclado_abre_derivado": {
  "html": "sha256:1d5f47e07189e0a4ca7d878db2fdd70af483a1cc95f0754275137f580e839faa:88936",
  "portals": "sha256:191d29eac8b05153e5a4b2acb0b085f5c6361261b09916d5ea940a3f34cf1471:6730",
  "store": {},
  "vibrate": 0
 },
 "backoff_escribe_sobre_el_derivado_visible": {
  "html": "sha256:660dd2ae7ccc6734b79bd584f7808685692100a5c711d3ffaf6bf36c9d2aaa49:88910",
  "portals": "sha256:f60961cb7df421eb16348020f59a0fad100096b200f5a9c0b177745cda1c1820:6731",
  "store": {"changed":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back 908×5 @8 · plan","s2 back ×5 @8 · plan"]}]},
  "vibrate": 0
 },
 "backoff_editado_85": {
  "html": "sha256:af4bdf8b13aeb9f1e9687142d9cb133499b56a64084a5da39e12ea08e940a956:88909",
  "portals": "sha256:e79646f5024f0e3ac82e07a63cd3840fbd304fa1ecb9becc220054ed1a2bc672:6730",
  "store": {"changed":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back 85×5 @8 · plan","s2 back ×5 @8 · plan"]}]},
  "vibrate": 0
 },
 "backoff_sigue_al_top": {
  "html": "sha256:d13ce9c940e6d93bfabeecd3cf803bac7209d0e20122b45b4f912cf94274e2a0:88910",
  "store": {"changed":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 110×3 @8 · plan","s1 back 85×5 @8 · plan","s2 back ×5 @8 · plan"]}]},
  "vibrate": 0
 },
 "backoff_editado_vaciado_no_vuelve_derivado": {
  "html": "sha256:c9657a0ecd984ca728acc3bf929922d012e59b98efcd0fea6b67414c11d863ce:88938",
  "portals": "sha256:2de4b85fec52e0ee61ab9599692fb596cfd3dea31ec17612f28d8f5561505d55:6729",
  "store": {"changed":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 110×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]}]},
  "vibrate": 0
 },
 "backoff_abrir_otro_campo_no_congela": {
  "html": "sha256:c9657a0ecd984ca728acc3bf929922d012e59b98efcd0fea6b67414c11d863ce:88938",
  "portals": "sha256:47237796bc18d015fde298933de239b2b03616f5fe15583160f74a1650198d0f:6754",
  "store": {},
  "vibrate": 0
 },
 "backoff_confirmar_escribe_derivado": {
  "html": "sha256:2509b2b6af3b40020c129abd22849ac7c4cbc78b5e64e5bef6929f9238c67c9d:88901",
  "store": {"changed":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 110×3 @8 · plan","s1 back ×5 @8 · plan","s2 back 100×5 @8 ✓ plan"]}]},
  "events": [{"seconds":120,"exerciseName":"Press Banca","next":"Extensión Tríceps Katana · serie 1"}],
  "vibrate": 1,
  "dexie": "igual al store"
 },
 "orden_teclado_abre_derivado": {
  "html": "sha256:1d5f47e07189e0a4ca7d878db2fdd70af483a1cc95f0754275137f580e839faa:88936",
  "portals": "sha256:191d29eac8b05153e5a4b2acb0b085f5c6361261b09916d5ea940a3f34cf1471:6730",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0
 },
 "orden_vaciar_derivado_no_deja_el_overlay": {
  "html": "sha256:1d5f47e07189e0a4ca7d878db2fdd70af483a1cc95f0754275137f580e839faa:88936",
  "portals": "sha256:bc445faeae13759b1a45f71bc0e2e067d60f2b9594659c327006fefc5b2d7507:6729",
  "store": {},
  "vibrate": 1
 },
 "borrar_serie_editada_y_vaciada": {
  "html": "sha256:1d5f47e07189e0a4ca7d878db2fdd70af483a1cc95f0754275137f580e839faa:88936",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0
 },
 "borrar_serie": {
  "html": "sha256:7c61e1d54a5deb0eb65d8674ca5e68df4b3a46f86ce4ed72d9daa7d66a6a09d1:85922",
  "store": {"changed":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s2 back ×5 @8 · plan"]}]},
  "toasts": [["Serie borrada","info",{"duration":8000,"action":"Deshacer"}]],
  "vibrate": 0,
  "dexie": "igual al store"
 },
 "borrar_serie_abrir_la_editada_vaciada": {
  "html": "sha256:ceb1b5f10831cf4b94fe50320260991bccf427858143404d344184d1f59c3a4a:85895",
  "portals": "sha256:191d29eac8b05153e5a4b2acb0b085f5c6361261b09916d5ea940a3f34cf1471:6730",
  "store": {"changed":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s2 back 90×5 @8 · plan"]}]},
  "vibrate": 0
 },
 "deshacer_serie": {
  "html": "sha256:1d5f47e07189e0a4ca7d878db2fdd70af483a1cc95f0754275137f580e839faa:88936",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "toasts": [["Serie borrada","info",{"duration":8000,"action":"Deshacer"}]],
  "vibrate": 0
 },
 "deshacer_serie_abrir_la_editada_vaciada": {
  "html": "sha256:b61270b5a2411625d6453ded85cff0ad48a5363ef076d888ecbce6dfe1cdd5e9:88909",
  "portals": "sha256:abd352f8977330a40d9705ab90946cfb9504a7c2ed6223c3a58f6e004bd24507:6727",
  "store": {"changed":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back 90×5 @8 · plan"]}]},
  "vibrate": 0
 },
 "deshacer_serie_abrir_la_restaurada": {
  "html": "sha256:b61270b5a2411625d6453ded85cff0ad48a5363ef076d888ecbce6dfe1cdd5e9:88909",
  "portals": "sha256:191d29eac8b05153e5a4b2acb0b085f5c6361261b09916d5ea940a3f34cf1471:6730",
  "store": {},
  "vibrate": 0
 },
 "borrar_la_editada": {
  "html": "sha256:7c61e1d54a5deb0eb65d8674ca5e68df4b3a46f86ce4ed72d9daa7d66a6a09d1:85922",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "toasts": [["Serie borrada","info",{"duration":8000,"action":"Deshacer"}]],
  "vibrate": 0
 },
 "borrar_la_editada_y_deshacer": {
  "html": "sha256:1d5f47e07189e0a4ca7d878db2fdd70af483a1cc95f0754275137f580e839faa:88936",
  "store": {"changed":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]}]},
  "vibrate": 0
 },
 "borrar_y_deshacer_abrir_la_editada": {
  "html": "sha256:b61270b5a2411625d6453ded85cff0ad48a5363ef076d888ecbce6dfe1cdd5e9:88909",
  "portals": "sha256:abd352f8977330a40d9705ab90946cfb9504a7c2ed6223c3a58f6e004bd24507:6727",
  "store": {"changed":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back 90×5 @8 · plan"]}]},
  "vibrate": 0
 },
 "borrar_ultima_serie": {
  "html": "sha256:7c61e1d54a5deb0eb65d8674ca5e68df4b3a46f86ce4ed72d9daa7d66a6a09d1:85922",
  "store": {"changed":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan"]}]},
  "toasts": [["Serie borrada","info",{"duration":8000,"action":"Deshacer"}]],
  "vibrate": 0
 },
 "borrar_ejercicio": {
  "html": "sha256:442e27d8ccc45462e0ed4bcc3ebe7b68ef48be17f9aa0241d953b9e74e4c2b1e:72746",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x1","x2","x3","x4","x5"],"exercises":[{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "toasts": [["Ejercicio borrado · Press Banca","info",{"duration":8000,"action":"Deshacer"}]],
  "vibrate": 0,
  "dexie": "igual al store"
 },
 "deshacer_ejercicio": {
  "html": "sha256:1d5f47e07189e0a4ca7d878db2fdd70af483a1cc95f0754275137f580e839faa:88936",
  "store": {"phase":["x1","x2","x3","x4","x5","x0"],"order":["x0","x1","x2","x3","x4","x5"],"changed":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]}]},
  "vibrate": 0
 },
 "deshacer_ejercicio_abrir_la_editada_vaciada": {
  "html": "sha256:b61270b5a2411625d6453ded85cff0ad48a5363ef076d888ecbce6dfe1cdd5e9:88909",
  "portals": "sha256:abd352f8977330a40d9705ab90946cfb9504a7c2ed6223c3a58f6e004bd24507:6727",
  "store": {"changed":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back 90×5 @8 · plan"]}]},
  "vibrate": 0
 },
 "borrar_ejercicio_de_superset": {
  "html": "sha256:eb2b5a8460fbbb0a337f7ba9179c944db141a79326260a2d9cc44d56f9d65b8c:73089",
  "store": {"phase":["x2","x3","x4","x5","x0"],"order":["x0","x2","x3","x4","x5"]},
  "toasts": [["Ejercicio borrado · Extensión Tríceps Katana","info",{"duration":8000,"action":"Deshacer"}]],
  "vibrate": 0
 },
 "deshacer_ejercicio_de_superset": {
  "html": "sha256:b61270b5a2411625d6453ded85cff0ad48a5363ef076d888ecbce6dfe1cdd5e9:88909",
  "store": {"phase":["x2","x3","x4","x5","x0","x1"],"order":["x0","x1","x2","x3","x4","x5"],"changed":[{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]}]},
  "vibrate": 0
 },
 "swap_derivados_cambiado": {
  "html": "sha256:2b38d4c4281166805aa26f7836079fbc13fae3d87050171da64ccbcd53fe8b3c:88365",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca con Pausa","eq":"barbell","tag":"main_lift","rest":120,"from":"Press Banca","sets":["s0 top × ·","s1 back × ·","s2 back 85× ·"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0
 },
 "swap_serie_1_sin_flag": {
  "html": "sha256:184f6677d812fbead64ca2ee3b00a129740cf38c5a8d593d7028b9a7270af011:88382",
  "portals": "sha256:d4bcee55440ea6ba566b14566a77bbc385f73ecef3ff23092a51bf8cfd2d7c03:6741",
  "store": {"changed":[{"id":"x0","name":"Press Banca con Pausa","eq":"barbell","tag":"main_lift","rest":120,"from":"Press Banca","sets":["s0 top 120× ·","s1 back ×5 @7.5 ·","s2 back 85× ·"]}]},
  "vibrate": 0
 },
 "swap_serie_2_hereda_el_flag_del_original": {
  "html": "sha256:518a2bbb1b2b46e602f9f4e5d7cfb9aacde5f913ec68e606f02075f41f243734:88564",
  "portals": "sha256:282a362ba461d8fbe5735859b70e82a53489f793a64ca2acb6d3f830451ecf58:6738",
  "store": {"changed":[{"id":"x0","name":"Press Banca con Pausa","eq":"barbell","tag":"main_lift","rest":120,"from":"Press Banca","sets":["s0 top 120× ·","s1 back ×5 @7.5 ·","s2 back × ·"]}]},
  "vibrate": 0
 },
 "mas_serie_reps": {
  "html": "sha256:72834a74c533909bc071fc0e83c1793369509108a74de127fea70fc8bd1847ca:92036",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"," normal × ·"]}]},
  "vibrate": 0
 },
 "mas_serie_tiempo": {
  "html": "sha256:759f38980744dfd02119c0220aebbe7cbfa7bc855cec924a53b9d86b05066d19:95015",
  "store": {"changed":[{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"," normal × · obj36s"]}]},
  "vibrate": 0
 },
 "mas_serie_hereda_tipo": {
  "html": "sha256:c725c2e35eb4ed3f3c518ac80372fa7fc99820aacb2835a3c6d346c4283d2d47:98205",
  "store": {"changed":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"," back × ·"]}]},
  "vibrate": 0,
  "dexie": "igual al store"
 },
 "selector_cambiar_abierto": {
  "html": "sha256:1d5f47e07189e0a4ca7d878db2fdd70af483a1cc95f0754275137f580e839faa:88936",
  "portals": "sha256:5501c739e46a5f8387a129fe988c91673ed747679c6e812b4b68ead7c120e79d:9451",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0
 },
 "cambiar_remo": {
  "html": "sha256:ec9fc9443621165e201a6c9edda71cb2edf9345f14cd1c40283bacfa8d0df54c:88172",
  "store": {"changed":[{"id":"x5","name":"Remo Mancuerna","eq":"dumbbell","rest":120,"from":"Dominadas","sets":["s0 normal × ·","s1 normal × ·"]}]},
  "vibrate": 0,
  "dexie": "igual al store"
 },
 "cambiar_vuelve_a_dominadas": {
  "html": "sha256:1d5f47e07189e0a4ca7d878db2fdd70af483a1cc95f0754275137f580e839faa:88936",
  "store": {"changed":[{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0
 },
 "selector_agregar_abierto": {
  "html": "sha256:1d5f47e07189e0a4ca7d878db2fdd70af483a1cc95f0754275137f580e839faa:88936",
  "portals": "sha256:5501c739e46a5f8387a129fe988c91673ed747679c6e812b4b68ead7c120e79d:9451",
  "store": {},
  "vibrate": 0
 },
 "agregar_hip_thrust": {
  "html": "sha256:1176c0c5fb9e23faa7040364c18fcee112aae4668ea1bac6991dc0fa53bbc997:98443",
  "store": {"phase":["x0","x1","x2","x3","x4","x5",1797260406000],"order":["x0","x1","x2","x3","x4","x5",1797260406000],"changed":[{"id":1797260406000,"name":"Hip Thrust","eq":"barbell","rest":180,"sets":[" normal 0×0 @0 ·"]}]},
  "vibrate": 0
 },
 "agregar_ya_presente": {
  "html": "sha256:3dfebead2306dd5580edac107189268290a6cecccc2fa0c8f1d7d0738c800445:108646",
  "store": {"phase":["x0","x1","x2","x3","x4","x5",1797260406000,1797260408000],"order":["x0","x1","x2","x3","x4","x5",1797260406000,1797260408000],"changed":[{"id":1797260408000,"name":"Dominadas","eq":"bodyweight","rest":60,"sets":[" normal 0×0 @0 ·"]}]},
  "toasts": [["\"Dominadas\" ya está en la sesión — agregando igualmente","info",null]],
  "vibrate": 0
 },
 "kp_abre_con_placeholder": {
  "html": "sha256:1d5f47e07189e0a4ca7d878db2fdd70af483a1cc95f0754275137f580e839faa:88936",
  "portals": "sha256:423379638e6bbc0e5e0f291e930b7835a7c7ff2cca1fc6dc27f6ba1d271046ec:6659",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0
 },
 "kp_escribe_peso": {
  "html": "sha256:183c91e7bf2899a6760a6e282a343a204d3eb779839170c2813afa332a0215e7:88937",
  "portals": "sha256:e4d29130b842a03c5feb4f1b07965f2873200c3a5c9848bd65f1bd84dfdc1261:6661",
  "store": {"changed":[{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.512×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0
 },
 "kp_siguiente_reps": {
  "html": "sha256:1fd126284cda6eba82b8af5a908fbfbff0299c269a26c24e9fff0fb161b191c8:88938",
  "portals": "sha256:e06503467a805b9b3e8298b592931164d5ed2c0a1d6b3e75e741a2c56884a61f:6687",
  "store": {"changed":[{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.512×55 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0
 },
 "kp_siguiente_rpe": {
  "html": "sha256:1fd126284cda6eba82b8af5a908fbfbff0299c269a26c24e9fff0fb161b191c8:88938",
  "portals": "sha256:09d64344ca08edc727106d0bd9873d9a77f50474e533def50eced23675696ceb:6661",
  "store": {},
  "vibrate": 0
 },
 "kp_siguiente_serie": {
  "html": "sha256:1fd126284cda6eba82b8af5a908fbfbff0299c269a26c24e9fff0fb161b191c8:88938",
  "portals": "sha256:0a01ea09b041dd75ee8c7f9640c3603465a2635e6cbf287a8da96b51ed896395:6670",
  "store": {},
  "vibrate": 0
 },
 "kp_cambia_a_rpe": {
  "html": "sha256:1fd126284cda6eba82b8af5a908fbfbff0299c269a26c24e9fff0fb161b191c8:88938",
  "portals": "sha256:2bd804389cea4f7ac55cbf85264589924ab78e37ccc85bd57f214cd3df2c7386:6670",
  "store": {},
  "vibrate": 0
 },
 "kp_cambia_a_reps": {
  "html": "sha256:1fd126284cda6eba82b8af5a908fbfbff0299c269a26c24e9fff0fb161b191c8:88938",
  "portals": "sha256:772b564e6c8ba1feebde9d773067d66bf4e2bc1302fb68985767e64c8041f892:6696",
  "store": {},
  "vibrate": 0
 },
 "kp_cierra_al_final": {
  "html": "sha256:1fd126284cda6eba82b8af5a908fbfbff0299c269a26c24e9fff0fb161b191c8:88938",
  "store": {},
  "vibrate": 0
 },
 "kp_cierra_con_escape": {
  "html": "sha256:1fd126284cda6eba82b8af5a908fbfbff0299c269a26c24e9fff0fb161b191c8:88938",
  "store": {},
  "vibrate": 0
 },
 "mover_abajo": {
  "html": "sha256:a86ee8a4685d2151b78aa1d1a6a96f80ffc8c031aed38cc39a8d19a2edb88fa9:88821",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0
 },
 "mover_arriba": {
  "html": "sha256:bf7e5bcace2c860a3fc3bc7372d15dcdaf6b3894985b65adf0c4b3c612e82bca:88821",
  "store": {"order":["x0","x1","x2","x3","x4","x5"]},
  "vibrate": 0
 },
 "mover_miembro_de_superset_arriba": {
  "html": "sha256:a86ee8a4685d2151b78aa1d1a6a96f80ffc8c031aed38cc39a8d19a2edb88fa9:88821",
  "store": {"order":["x1","x0","x2","x3","x4","x5"]},
  "vibrate": 0
 },
 "mover_miembro_de_superset_abajo": {
  "html": "sha256:bf7e5bcace2c860a3fc3bc7372d15dcdaf6b3894985b65adf0c4b3c612e82bca:88821",
  "store": {"order":["x0","x1","x2","x3","x4","x5"]},
  "vibrate": 0
 },
 "encadenar_plancha_dominadas": {
  "html": "sha256:2f9ed9684bba967a66b6bc8f81d78f57a41d663785b2cd1978301f4b4458f477:89856",
  "store": {"changed":[{"id":"x4","name":"Plancha","eq":"bodyweight","ss":"ss","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","ss":"ss","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0
 },
 "desencadenar_plancha_dominadas": {
  "html": "sha256:bf7e5bcace2c860a3fc3bc7372d15dcdaf6b3894985b65adf0c4b3c612e82bca:88821",
  "store": {"changed":[{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0
 },
 "terminar_ejercicio": {
  "html": "sha256:307c578d4d22fc8bbbbc1cb4d644586eff7f02dab68241d2e20eed5ada41670b:88850",
  "store": {"changed":[{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"fin":"+7s","plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0
 },
 "terminar_superset": {
  "html": "sha256:8a959cbf97e45dc5d01926d57d6063b2c071999a05f10ba177ef3ee480af5319:88880",
  "store": {"changed":[{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"fin":"+8s","plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"fin":"+8s","plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]}]},
  "vibrate": 0
 },
 "tipo_de_serie_siguiente": {
  "html": "sha256:cdb912fc1cef03e99e17a32fa1fd6e96d78b79a4ae7a8889257053fa5baf25db:88967",
  "store": {"changed":[{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"fin":"+7s","plan":2,"sets":["s0 warmup 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0
 },
 "descanso_siguiente": {
  "html": "sha256:82f8c1ab85fc856e39b102870c41f9b3e94240dc65ded1b23aba7c84975a531b:88967",
  "store": {"changed":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":180,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]}]},
  "vibrate": 0
 },
 "nota_ejercicio_abierta": {
  "html": "sha256:2554f77a6b39605a8439f8430de702520c7002b5e9eafff0bf0917ecf17a95f9:91848",
  "store": {},
  "vibrate": 0
 },
 "nota_ejercicio_guardada": {
  "html": "sha256:1aa2b4430e370e8f5ceb862c425f07282d7840c0223a8bf35fd5c04a202f616a:88967",
  "store": {"changed":[{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"fin":"+7s","note":"Muñeca molesta","plan":2,"sets":["s0 warmup 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0,
  "dexie": "igual al store"
 },
 "picker_tipo_abierto": {
  "html": "sha256:1d5f47e07189e0a4ca7d878db2fdd70af483a1cc95f0754275137f580e839faa:88936",
  "portals": "sha256:91eb890a4ca978c0fa9a9439481e75f40f054ff89b02e0e46b1a52c8c871de1e:2638",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0
 },
 "picker_tipo_elegido": {
  "html": "sha256:468c9837b4f158b54538b33132803eaa12ef2420c82b7fe0feaa1bb17926fca2:88932",
  "store": {},
  "vibrate": 0
 },
 "picker_medicion_abierto": {
  "html": "sha256:468c9837b4f158b54538b33132803eaa12ef2420c82b7fe0feaa1bb17926fca2:88932",
  "portals": "sha256:3a378183b0b3d4e4ff7106b8ac176f164840250d20ecd6ef8d6d7387cadd3722:1573",
  "store": {},
  "vibrate": 0
 },
 "picker_medicion_tiempo_abre_companero": {
  "html": "sha256:02846de67dc6c2ca0f1503054c1a7df221d97f96c7bddf46d8d0be3b6f40c756:89086",
  "portals": "sha256:8a25f6ede0c62395bda47be811dea1f18538dc6a0ba0cde10db37993eb324b01:1576",
  "store": {},
  "vibrate": 0
 },
 "picker_companero_elegido": {
  "html": "sha256:ed491ac0e7f9d4dba80fbe22880fca0e7ff4bd37031c37869e6af2f8d59b7f69:89864",
  "store": {},
  "vibrate": 0
 },
 "fin_origen_abierto": {
  "html": "sha256:942c40fc0ab46c4a8be605b98554037743f773c7e38aa620a8b5ea8b0e69dc85:88916",
  "portals": "sha256:e4631f4d10212945b838189ed8cc6ab9d2723d70ca138508be9061fac5d08a15:3365",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 ✓ plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 ✓ plan","s1 normal 12.5×5 @7 · plan"]}]},
  "events": [{"seconds":120,"exerciseName":"Dominadas","next":"Dominadas · serie 2"},{"seconds":120,"exerciseName":"Press Banca","next":"Press Banca · serie 2"}],
  "vibrate": 2
 },
 "fin_origen_actualizar_marcado": {
  "html": "sha256:942c40fc0ab46c4a8be605b98554037743f773c7e38aa620a8b5ea8b0e69dc85:88916",
  "portals": "sha256:23638c5792766675c62cdb7fd29c6349b62b6f502979751d3180a3ccb27acfca:3364",
  "store": {},
  "vibrate": 0
 },
 "fin_origen_confirmar_actualizando": {
  "html": "sha256:942c40fc0ab46c4a8be605b98554037743f773c7e38aa620a8b5ea8b0e69dc85:88916",
  "portals": "sha256:23638c5792766675c62cdb7fd29c6349b62b6f502979751d3180a3ccb27acfca:3364",
  "store": {},
  "calls": [["finish","TORSO",{"updateRoutineId":"r-torso"},6]],
  "vibrate": 0
 },
 "fin_origen_confirmar_sin_actualizar": {
  "html": "sha256:7e0fcfcd8a71803f884a18f51dee3f38ab1c3ab290b01294e8c58f50c20e7aeb:88926",
  "portals": "sha256:d6d3ea83a2650a6f67792d2b9dcf62620ec5cf3e9fe2cc0bb689f2c54abc018a:3365",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 ✓ plan","s1 normal 12.5×5 @7 · plan"]}]},
  "events": [{"seconds":120,"exerciseName":"Dominadas","next":"Dominadas · serie 2"}],
  "calls": [["finish","TORSO",false,6]],
  "vibrate": 1
 },
 "fin_origen_volver": {
  "html": "sha256:7e0fcfcd8a71803f884a18f51dee3f38ab1c3ab290b01294e8c58f50c20e7aeb:88926",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 ✓ plan","s1 normal 12.5×5 @7 · plan"]}]},
  "events": [{"seconds":120,"exerciseName":"Dominadas","next":"Dominadas · serie 2"}],
  "vibrate": 1
 },
 "fin_origen_descartar": {
  "html": "sha256:7e0fcfcd8a71803f884a18f51dee3f38ab1c3ab290b01294e8c58f50c20e7aeb:88926",
  "portals": "sha256:d6d3ea83a2650a6f67792d2b9dcf62620ec5cf3e9fe2cc0bb689f2c54abc018a:3365",
  "store": {},
  "calls": [["discard"]],
  "vibrate": 0
 },
 "fin_libre_abierto": {
  "html": "sha256:2fe6fabbfdfda26d8f29779d524fb726838d26dd666d51352e0e67832c28902e:13599",
  "portals": "sha256:6b794b0df5b0ffc12d0a7827db59c60bb6c8a249b42fda35f671d94846e8ea51:2921",
  "store": {"id":"session","name":"LIBRE","routineId":null,"start":"+0s","phase":["e1"],"exercises":[{"id":"e1","name":"Dominadas","eq":"bodyweight","rest":90,"sets":["s1 normal 10×5 ✓","s2 normal 10×5 ✓"]}]},
  "events": [{"seconds":90,"exerciseName":"Dominadas","next":"Dominadas · serie 2"},{"seconds":90,"exerciseName":"Dominadas","next":null}],
  "vibrate": 2
 },
 "fin_libre_plantilla_nueva_conflicto": {
  "html": "sha256:2fe6fabbfdfda26d8f29779d524fb726838d26dd666d51352e0e67832c28902e:13599",
  "portals": "sha256:d3fb64f2109815669de94b3a6158b8b963bcc7d3487de61a6f7be334b5d6e39b:3421",
  "store": {},
  "vibrate": 0
 },
 "fin_libre_actualiza_existente": {
  "html": "sha256:2fe6fabbfdfda26d8f29779d524fb726838d26dd666d51352e0e67832c28902e:13599",
  "portals": "sha256:4c9eeb95c367d37c142dcb9c9ef4e2a4858d97cfa42d30e666d4e32bf5a5f960:3216",
  "store": {},
  "vibrate": 0
 },
 "fin_libre_confirmar_fusion": {
  "html": "sha256:2fe6fabbfdfda26d8f29779d524fb726838d26dd666d51352e0e67832c28902e:13599",
  "portals": "sha256:4c9eeb95c367d37c142dcb9c9ef4e2a4858d97cfa42d30e666d4e32bf5a5f960:3216",
  "store": {},
  "calls": [["finish","LIBRE",{"updateRoutineId":"r-libre"},1]],
  "vibrate": 0
 },
 "fin_libre_con_series_sin_marcar": {
  "html": "sha256:d4df297694b74b070c04a3cb7b7aab74884c3dfb7b8e2b3072ab248ece8f140c:13609",
  "portals": "sha256:6cf39067122c592d34e3738d2fa4beb57e631a710fc08ff436fc81bec6856902:3536",
  "store": {"id":"session","name":"LIBRE","routineId":null,"start":"+0s","phase":["e1"],"exercises":[{"id":"e1","name":"Dominadas","eq":"bodyweight","rest":90,"sets":["s1 normal 10×5 ✓","s2 normal 10×5 ·"]}]},
  "events": [{"seconds":90,"exerciseName":"Dominadas","next":"Dominadas · serie 2"}],
  "vibrate": 1
 },
 "fin_libre_confirmar_plantilla_nueva": {
  "html": "sha256:d4df297694b74b070c04a3cb7b7aab74884c3dfb7b8e2b3072ab248ece8f140c:13609",
  "portals": "sha256:70a863301d05e907b7ef07a3bffe191050f4e6b6d05bb16ad8f2018419961286:3535",
  "store": {},
  "calls": [["finish","LIBRE",true,1]],
  "vibrate": 0
 },
 "fin_vacia_abierto": {
  "html": "sha256:1d5f47e07189e0a4ca7d878db2fdd70af483a1cc95f0754275137f580e839faa:88936",
  "portals": "sha256:fb39689c08af4de9fb788a9683bd894abd3c2ff2f697aefdbc18cc9b32d081c3:2316",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 · plan","s1 normal 12.5×5 @7 · plan"]}]},
  "vibrate": 0
 },
 "fin_vacia_descartar": {
  "html": "sha256:1d5f47e07189e0a4ca7d878db2fdd70af483a1cc95f0754275137f580e839faa:88936",
  "portals": "sha256:fb39689c08af4de9fb788a9683bd894abd3c2ff2f697aefdbc18cc9b32d081c3:2316",
  "store": {},
  "calls": [["discard"]],
  "vibrate": 0
 },
 "fin_origen_archivada": {
  "html": "sha256:7e0fcfcd8a71803f884a18f51dee3f38ab1c3ab290b01294e8c58f50c20e7aeb:88926",
  "portals": "sha256:50539cc5ed405e49f99d4a623a7b028ca632b63bd8944261bde663ad9d3c78e1:3787",
  "store": {"id":"session","name":"TORSO","routineId":"r-torso","start":"+0s","phase":["x0","x1","x2","x3","x4","x5"],"exercises":[{"id":"x0","name":"Press Banca","eq":"barbell","tag":"main_lift","rest":120,"plan":3,"sets":["s0 top 100×3 @8 · plan","s1 back ×5 @8 · plan","s2 back ×5 @8 · plan"]},{"id":"x1","name":"Extensión Tríceps Katana","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 18.25× · plan","s1 normal 18.25× · plan","s2 normal 18.25× · plan"]},{"id":"x2","name":"Curl Bayesiano","eq":"dumbbell","ss":"ss-imported-1797260400000-0","rest":120,"plan":3,"sets":["s0 normal 21.75×10 @8 · plan","s1 normal 21.75×10 @8 · plan","s2 normal 21.75×10 @8 · plan"]},{"id":"x3","name":"Laterales en Polea","eq":"cable","ss":"ss-imported-1797260400000-0","rest":120,"plan":2,"sets":["s0 normal 5×12 @8 · plan","s1 normal 5×12 @8 · plan"]},{"id":"x4","name":"Plancha","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal × · obj36s plan","s1 normal × · obj36s plan"]},{"id":"x5","name":"Dominadas","eq":"bodyweight","rest":120,"plan":2,"sets":["s0 normal 12.5×5 @7 ✓ plan","s1 normal 12.5×5 @7 · plan"]}]},
  "events": [{"seconds":120,"exerciseName":"Dominadas","next":"Dominadas · serie 2"}],
  "vibrate": 1
 }
};
