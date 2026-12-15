// Golden de la SESIÓN ACTIVA (frente 1 del rediseño: refactor de ActiveSession.jsx sin cambio de comportamiento).
// Capturado sobre main (e332977) ANTES de tocar el componente, con tests/activeSessionGolden.test.js + tests/helpers/activeSessionHarness.js.
// Por estado: html / portals (huellas sha256 del HTML), store (la sesión, legible), events (iron-cmdr:start-rest-timer), toasts, calls, vibrate, timers.
// El refactor debe dejar este archivo en 0 líneas de diff. Para ver qué cambió: GOLDEN_RAW=/ruta/raw.json npx vitest run tests/activeSessionGolden.test.js
// y GOLDEN_DUMP=/ruta/dump.json para volcar los estados actuales. No se regenera sin revisar cada diferencia contra main.
export default {
 "inicial_vacia": {
  "html": "sha256:b23a4480fe490cc1fb06d85d94f1992aa7a03884874824ea9c3ca9c3f4222292:1230",
  "store": {
   "id": "session-1797260400000",
   "name": "Entrenamiento Libre",
   "routineId": null,
   "start": "+0s",
   "phase": [],
   "exercises": []
  },
  "vibrate": 0,
  "dexie": "igual al store"
 },
 "inicial_importada": {
  "html": "sha256:438c54ce7266fa5a78d83442edd98e27d089782200fe8041a0c07d8f61fb7d1f:88966",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0,
  "dexie": "igual al store"
 },
 "objetivo_pb_abierto": {
  "html": "sha256:c71b469213dfac7b67c92c79bf1624957b88020d8029093be281269cf1bfbd6b:89414",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "objetivo_ka_abierto": {
  "html": "sha256:64d9e037f085e0de72c81231d1d194333ebedc733a42147141fedf7be28d3131:89738",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "coach_pb_abierto": {
  "html": "sha256:ead2ad7a92565ed75dce1ca2581253d1a9bf615d6f82db94535df63496839e5f:90033",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "plan_del_coach_abierto": {
  "html": "sha256:0b59086dca1f20de06c0bef5fffe1eea43d20ff0125ae6bfacdc70d775720529:90200",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "completar_normal": {
  "html": "sha256:b7f9e4a098593f07296188fb52f325d4c429d14be5f1591203ef17d165f7b7d8:88956",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 ✓ plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "events": [
   {
    "seconds": 120,
    "exerciseName": "Dominadas",
    "next": "Dominadas · serie 2"
   }
  ],
  "vibrate": 1
 },
 "completar_superset_no_ultimo": {
  "html": "sha256:16ac68ca1ce3630571f75b383d605b72a9238ff4ae2324ba70cc004faccc4c19:88919",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× @7 ✓ plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 ✓ plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 1
 },
 "completar_superset_medio": {
  "html": "sha256:5345370455c4f6e25c0174a0167d3b26e8859bba64149955d474c45bf1fdb052:88909",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× @7 ✓ plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 ✓ plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 ✓ plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 1
 },
 "completar_superset_ultimo": {
  "html": "sha256:dff7911ba7d18711458388a480f9c4980b68b6660ddf5877c7eabf8284faef71:88899",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× @7 ✓ plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 ✓ plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 ✓ plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 ✓ plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "events": [
   {
    "seconds": 120,
    "exerciseName": "Laterales en Polea",
    "next": "Extensión Tríceps Katana · serie 2"
   }
  ],
  "vibrate": 1
 },
 "desmarcar": {
  "html": "sha256:4791b060e18cf43b21c85219b9853db75e6b6bb1cd96ab91f7478a2f692e1df6:88909",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× @7 ✓ plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 ✓ plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 ✓ plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "completar_por_tiempo": {
  "html": "sha256:6eca34397622bf5ed346ed23559b138ea4b6674185cee238ba3fff20cbef3acf:88931",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× @7 ✓ plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 ✓ plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 ✓ plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × ✓ obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "events": [
   {
    "seconds": 120,
    "exerciseName": "Plancha",
    "next": "Plancha · serie 2"
   }
  ],
  "vibrate": 1
 },
 "completar_top_con_placeholder": {
  "html": "sha256:759e8e49600d50ea680865d3b0db4ed037f6fccc2a68beb5dab00062727f0b01:88921",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 ✓ plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× @7 ✓ plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 ✓ plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 ✓ plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × ✓ obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "events": [
   {
    "seconds": 120,
    "exerciseName": "Press Banca",
    "next": "Press Banca · serie 2"
   }
  ],
  "vibrate": 1
 },
 "doble_toque_mismo_tick": {
  "html": "sha256:1f5cbbb078752fda595f0eb72a33269336e1f7b4e62c799c1198d2f0c12ebdb6:88874",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 ✓ plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× @7 ✓ plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× @7 ✓ plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 ✓ plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 ✓ plan",
      "imp-set-1797260400000-1 normal 5×12 @8 ✓ plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × ✓ obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "events": [
   {
    "seconds": 120,
    "exerciseName": "Laterales en Polea",
    "next": "Extensión Tríceps Katana · serie 3"
   }
  ],
  "vibrate": 2
 },
 "hold_corriendo_normal": {
  "html": "sha256:b7f9e4a098593f07296188fb52f325d4c429d14be5f1591203ef17d165f7b7d8:88956",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 ✓ plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 1,
  "timers": [
   "ironcmdr_timedset_timer_ghost_0"
  ]
 },
 "hold_corriendo_por_tiempo": {
  "html": "sha256:e4fb6fdecef987e6f0fd09ccc6aa6613aa6b06e697f8486a36cd3fc5f48501ae:88978",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × ✓ obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 ✓ plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 1,
  "timers": [
   "ironcmdr_timedset_timer_ghost_0"
  ]
 },
 "hold_corriendo_ultimo_superset": {
  "html": "sha256:0b2c32555a98d4f580a7d090061cce8de40b8fb45849b5bf310743bbf65ad031:88968",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 ✓ plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × ✓ obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 ✓ plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 1,
  "timers": [
   "ironcmdr_timedset_timer_ghost_0"
  ]
 },
 "hold_detenido_normal": {
  "html": "sha256:750bf2804d8032db0fe4daa216a2be4e177517e912e25c0094a32d2ba71ac774:88958",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 ✓ plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × ✓ obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 ✓ plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 ✓ plan"
     ]
    }
   ]
  },
  "events": [
   {
    "seconds": 120,
    "exerciseName": "Dominadas",
    "next": null
   }
  ],
  "vibrate": 1,
  "timers": [
   "ironcmdr_timedset_timer_ghost_0"
  ]
 },
 "hold_detenido_por_tiempo": {
  "html": "sha256:9c8364e28beebe981b21111406961a108dcac84ef8b061c497eac512c1749219:88980",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 ✓ plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × ✓ obj36s plan",
      "imp-set-1797260400000-1 normal × ✓ obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 ✓ plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 ✓ plan"
     ]
    }
   ]
  },
  "events": [
   {
    "seconds": 120,
    "exerciseName": "Plancha",
    "next": "Dominadas · serie 1"
   }
  ],
  "vibrate": 1,
  "timers": [
   "ironcmdr_timedset_timer_ghost_0"
  ]
 },
 "timed_superset_encadenado": {
  "html": "sha256:3fc0c80efd52d3ad5cdebc0de95b74850ca68bc7eb6703df7a75b919f24e662b:90001",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": "ss-1797260401000",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": "ss-1797260401000",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "timed_superset_no_ultimo": {
  "html": "sha256:7a0006ad59d1bfda31f3793b9ef39864477b3a953a06e39ed076ca0e2c92efa0:90023",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": "ss-1797260401000",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × ✓ obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": "ss-1797260401000",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 1
 },
 "timed_superset_ultimo": {
  "html": "sha256:21d3f0d48f7113e7a8da795697dddcdd5272c908af5f7af13cdcfeebc0916b84:90013",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": "ss-1797260401000",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × ✓ obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": "ss-1797260401000",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 ✓ plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "events": [
   {
    "seconds": 120,
    "exerciseName": "Dominadas",
    "next": "Plancha · serie 2"
   }
  ],
  "vibrate": 1
 },
 "timed_ultimo_superset_armado": {
  "html": "sha256:90c3781562c710cedfe773e8666d03c787491af01be9e61eb097ae35627c2d0e:90001",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": "ss-1797260402000",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": "ss-1797260402000",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "timed_ultimo_doble_toque_mismo_tick": {
  "html": "sha256:0586893813d2e865600cf0ff3a2a427fb95afec50284394137e3c49d83a621a3:90013",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": "ss-1797260402000",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 ✓ plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": "ss-1797260402000",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × ✓ obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    }
   ]
  },
  "events": [
   {
    "seconds": 120,
    "exerciseName": "Plancha",
    "next": "Dominadas · serie 2"
   }
  ],
  "vibrate": 2
 },
 "backoff_inicial": {
  "html": "sha256:438c54ce7266fa5a78d83442edd98e27d089782200fe8041a0c07d8f61fb7d1f:88966",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "backoff_teclado_abre_derivado": {
  "html": "sha256:438c54ce7266fa5a78d83442edd98e27d089782200fe8041a0c07d8f61fb7d1f:88966",
  "portals": "sha256:191d29eac8b05153e5a4b2acb0b085f5c6361261b09916d5ea940a3f34cf1471:6730",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "backoff_escribe_sobre_el_derivado_visible": {
  "html": "sha256:c2c84c9066837eb12f169187cffa8801d0344b24bb931b10e911084e831562dd:88940",
  "portals": "sha256:f60961cb7df421eb16348020f59a0fad100096b200f5a9c0b177745cda1c1820:6731",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back 908×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "backoff_editado_85": {
  "html": "sha256:a6b9d09ba85d1b5985512ee7842e2d8e4f72d40bebc9566d27c088de2d9df4c4:88939",
  "portals": "sha256:e79646f5024f0e3ac82e07a63cd3840fbd304fa1ecb9becc220054ed1a2bc672:6730",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back 85×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "backoff_sigue_al_top": {
  "html": "sha256:01b88bd14bec6b16712e0fe0d91f50cb0e5dfa8be02369bfc734944c23ee25e2:88940",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 110×3 @8 · plan",
      "imp-set-1797260400000-1 back 85×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "backoff_editado_vaciado_no_vuelve_derivado": {
  "html": "sha256:d259c24955855e7168a753c3eccfd08bb479c634c62449b3f4341d87a5f21d30:88968",
  "portals": "sha256:2de4b85fec52e0ee61ab9599692fb596cfd3dea31ec17612f28d8f5561505d55:6729",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 110×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "backoff_abrir_otro_campo_no_congela": {
  "html": "sha256:d259c24955855e7168a753c3eccfd08bb479c634c62449b3f4341d87a5f21d30:88968",
  "portals": "sha256:47237796bc18d015fde298933de239b2b03616f5fe15583160f74a1650198d0f:6754",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 110×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "backoff_confirmar_escribe_derivado": {
  "html": "sha256:61cd913a312991191b12616aafe7126843654ea89dead1de59cac1a31b74eac7:88931",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 110×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back 100×5 @8 ✓ plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "events": [
   {
    "seconds": 120,
    "exerciseName": "Press Banca",
    "next": "Extensión Tríceps Katana · serie 1"
   }
  ],
  "vibrate": 1,
  "dexie": "igual al store"
 },
 "orden_teclado_abre_derivado": {
  "html": "sha256:438c54ce7266fa5a78d83442edd98e27d089782200fe8041a0c07d8f61fb7d1f:88966",
  "portals": "sha256:191d29eac8b05153e5a4b2acb0b085f5c6361261b09916d5ea940a3f34cf1471:6730",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "orden_vaciar_derivado_no_deja_el_overlay": {
  "html": "sha256:438c54ce7266fa5a78d83442edd98e27d089782200fe8041a0c07d8f61fb7d1f:88966",
  "portals": "sha256:bc445faeae13759b1a45f71bc0e2e067d60f2b9594659c327006fefc5b2d7507:6729",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 1
 },
 "borrar_serie_editada_y_vaciada": {
  "html": "sha256:438c54ce7266fa5a78d83442edd98e27d089782200fe8041a0c07d8f61fb7d1f:88966",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "borrar_serie": {
  "html": "sha256:d82782223da39b5b82e3e28748ecd549d5b2881043338c8d90c1a7376a6a828a:85952",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "toasts": [
   [
    "Serie borrada",
    "info",
    {
     "duration": 8000,
     "action": "Deshacer"
    }
   ]
  ],
  "vibrate": 0,
  "dexie": "igual al store"
 },
 "borrar_serie_abrir_la_editada_vaciada": {
  "html": "sha256:2a39bb911be7d5d6ce07b466309e64c7061ba78a9952829fc328b3fe152bdc36:85925",
  "portals": "sha256:191d29eac8b05153e5a4b2acb0b085f5c6361261b09916d5ea940a3f34cf1471:6730",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-2 back 90×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "deshacer_serie": {
  "html": "sha256:438c54ce7266fa5a78d83442edd98e27d089782200fe8041a0c07d8f61fb7d1f:88966",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "toasts": [
   [
    "Serie borrada",
    "info",
    {
     "duration": 8000,
     "action": "Deshacer"
    }
   ]
  ],
  "vibrate": 0
 },
 "deshacer_serie_abrir_la_editada_vaciada": {
  "html": "sha256:05b6788723a0ecbe99414c6d399fea3fbe7946265ddf27aca19557cf2ef25754:88939",
  "portals": "sha256:abd352f8977330a40d9705ab90946cfb9504a7c2ed6223c3a58f6e004bd24507:6727",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back 90×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "deshacer_serie_abrir_la_restaurada": {
  "html": "sha256:05b6788723a0ecbe99414c6d399fea3fbe7946265ddf27aca19557cf2ef25754:88939",
  "portals": "sha256:191d29eac8b05153e5a4b2acb0b085f5c6361261b09916d5ea940a3f34cf1471:6730",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back 90×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "borrar_la_editada": {
  "html": "sha256:d82782223da39b5b82e3e28748ecd549d5b2881043338c8d90c1a7376a6a828a:85952",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "toasts": [
   [
    "Serie borrada",
    "info",
    {
     "duration": 8000,
     "action": "Deshacer"
    }
   ]
  ],
  "vibrate": 0
 },
 "borrar_la_editada_y_deshacer": {
  "html": "sha256:438c54ce7266fa5a78d83442edd98e27d089782200fe8041a0c07d8f61fb7d1f:88966",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "borrar_y_deshacer_abrir_la_editada": {
  "html": "sha256:05b6788723a0ecbe99414c6d399fea3fbe7946265ddf27aca19557cf2ef25754:88939",
  "portals": "sha256:abd352f8977330a40d9705ab90946cfb9504a7c2ed6223c3a58f6e004bd24507:6727",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back 90×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "borrar_ultima_serie": {
  "html": "sha256:d82782223da39b5b82e3e28748ecd549d5b2881043338c8d90c1a7376a6a828a:85952",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "toasts": [
   [
    "Serie borrada",
    "info",
    {
     "duration": 8000,
     "action": "Deshacer"
    }
   ]
  ],
  "vibrate": 0
 },
 "borrar_ejercicio": {
  "html": "sha256:bf6a97e0ea3a160e6162331616b30eff4f8705e5d0ac72628e13467f38332bfe:72771",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "toasts": [
   [
    "Ejercicio borrado · Press Banca",
    "info",
    {
     "duration": 8000,
     "action": "Deshacer"
    }
   ]
  ],
  "vibrate": 0,
  "dexie": "igual al store"
 },
 "deshacer_ejercicio": {
  "html": "sha256:438c54ce7266fa5a78d83442edd98e27d089782200fe8041a0c07d8f61fb7d1f:88966",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5",
    "imp-ex-1797260400000-0"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "deshacer_ejercicio_abrir_la_editada_vaciada": {
  "html": "sha256:05b6788723a0ecbe99414c6d399fea3fbe7946265ddf27aca19557cf2ef25754:88939",
  "portals": "sha256:abd352f8977330a40d9705ab90946cfb9504a7c2ed6223c3a58f6e004bd24507:6727",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5",
    "imp-ex-1797260400000-0"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back 90×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "borrar_ejercicio_de_superset": {
  "html": "sha256:2e8d4eb5717e803c40223b8c95569be7b406a9d96ef32e216fbd69da9d257fa4:73114",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5",
    "imp-ex-1797260400000-0"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back 90×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "toasts": [
   [
    "Ejercicio borrado · Extensión Tríceps Katana",
    "info",
    {
     "duration": 8000,
     "action": "Deshacer"
    }
   ]
  ],
  "vibrate": 0
 },
 "deshacer_ejercicio_de_superset": {
  "html": "sha256:05b6788723a0ecbe99414c6d399fea3fbe7946265ddf27aca19557cf2ef25754:88939",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5",
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back 90×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "swap_derivados_cambiado": {
  "html": "sha256:9d8ca6f37910aa5c4903dad02937c07916e9bd0d32b477e714dcf9427dd55189:88395",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca con Pausa",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "replacedFrom": "Press Banca",
     "sets": [
      "imp-set-1797260400000-0 top × ·",
      "imp-set-1797260400000-1 back × ·",
      "imp-set-1797260400000-2 back 85× ·"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "swap_serie_1_sin_flag": {
  "html": "sha256:f9cce9601792356501bbdc796fb923594ddb5bf7cf0c4129c68327a8e0821239:88412",
  "portals": "sha256:d4bcee55440ea6ba566b14566a77bbc385f73ecef3ff23092a51bf8cfd2d7c03:6741",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca con Pausa",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "replacedFrom": "Press Banca",
     "sets": [
      "imp-set-1797260400000-0 top 120× ·",
      "imp-set-1797260400000-1 back ×5 @7.5 ·",
      "imp-set-1797260400000-2 back 85× ·"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "swap_serie_2_hereda_el_flag_del_original": {
  "html": "sha256:b2d192de5329c7ea3299eeefff12bb4ecd0c4f03b426565086d7a23cde6c8831:88594",
  "portals": "sha256:282a362ba461d8fbe5735859b70e82a53489f793a64ca2acb6d3f830451ecf58:6738",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca con Pausa",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "replacedFrom": "Press Banca",
     "sets": [
      "imp-set-1797260400000-0 top 120× ·",
      "imp-set-1797260400000-1 back ×5 @7.5 ·",
      "imp-set-1797260400000-2 back × ·"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "mas_serie_reps": {
  "html": "sha256:b264a2b6a469d63b72dd1583effedf78ba18a725b284c2a7959a9680f179571e:92066",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan",
      " normal × ·"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "mas_serie_tiempo": {
  "html": "sha256:c31a6089dcb62c18f7069a255cc4b31e5c7a83489467e393e43c5400e7b0ffc9:95045",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan",
      " normal × · obj36s"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan",
      " normal × ·"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "mas_serie_hereda_tipo": {
  "html": "sha256:6570b9a1d5ece81507ada5c588b5a9b582ecac08b728e55847b5daddbc83227c:98235",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan",
      " back × ·"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan",
      " normal × · obj36s"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan",
      " normal × ·"
     ]
    }
   ]
  },
  "vibrate": 0,
  "dexie": "igual al store"
 },
 "selector_cambiar_abierto": {
  "html": "sha256:438c54ce7266fa5a78d83442edd98e27d089782200fe8041a0c07d8f61fb7d1f:88966",
  "portals": "sha256:5501c739e46a5f8387a129fe988c91673ed747679c6e812b4b68ead7c120e79d:9451",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "cambiar_remo": {
  "html": "sha256:7a4eef4992d10820a23edc40f95e2f66c1982b8cadc2f2aeb71d6aa5f7365d1a:88202",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Remo Mancuerna",
     "equipment": "dumbbell",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "replacedFrom": "Dominadas",
     "sets": [
      "imp-set-1797260400000-0 normal × ·",
      "imp-set-1797260400000-1 normal × ·"
     ]
    }
   ]
  },
  "vibrate": 0,
  "dexie": "igual al store"
 },
 "cambiar_vuelve_a_dominadas": {
  "html": "sha256:438c54ce7266fa5a78d83442edd98e27d089782200fe8041a0c07d8f61fb7d1f:88966",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "selector_agregar_abierto": {
  "html": "sha256:438c54ce7266fa5a78d83442edd98e27d089782200fe8041a0c07d8f61fb7d1f:88966",
  "portals": "sha256:5501c739e46a5f8387a129fe988c91673ed747679c6e812b4b68ead7c120e79d:9451",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "agregar_hip_thrust": {
  "html": "sha256:180b88faf2eab868472f8711e686358082ffc9025de315eceb881957abcc8602:98478",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5",
    1797260406000
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    },
    {
     "id": 1797260406000,
     "name": "Hip Thrust",
     "equipment": "barbell",
     "tag": null,
     "ss": null,
     "rest": 180,
     "finished": null,
     "sets": [
      " normal 0×0 @0 ·"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "agregar_ya_presente": {
  "html": "sha256:a3b0189bb8ce514f8cbd6ed4c8ba78029beb2947d08d27a6055da0118d8ccbdb:108686",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5",
    1797260406000,
    1797260408000
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    },
    {
     "id": 1797260406000,
     "name": "Hip Thrust",
     "equipment": "barbell",
     "tag": null,
     "ss": null,
     "rest": 180,
     "finished": null,
     "sets": [
      " normal 0×0 @0 ·"
     ]
    },
    {
     "id": 1797260408000,
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 60,
     "finished": null,
     "sets": [
      " normal 0×0 @0 ·"
     ]
    }
   ]
  },
  "toasts": [
   [
    "\"Dominadas\" ya está en la sesión — agregando igualmente",
    "info",
    null
   ]
  ],
  "vibrate": 0
 },
 "kp_abre_con_placeholder": {
  "html": "sha256:438c54ce7266fa5a78d83442edd98e27d089782200fe8041a0c07d8f61fb7d1f:88966",
  "portals": "sha256:423379638e6bbc0e5e0f291e930b7835a7c7ff2cca1fc6dc27f6ba1d271046ec:6659",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "kp_escribe_peso": {
  "html": "sha256:301261bc523999902b5fe4d47adbddff1b8153e8e4ea272c0143e3c3ae2e8fad:88967",
  "portals": "sha256:e4d29130b842a03c5feb4f1b07965f2873200c3a5c9848bd65f1bd84dfdc1261:6661",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.512×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "kp_siguiente_reps": {
  "html": "sha256:a1090e2155cc5f8da232d0b808be9e48ea38871bca76b5c97efd43988c9a408c:88968",
  "portals": "sha256:e06503467a805b9b3e8298b592931164d5ed2c0a1d6b3e75e741a2c56884a61f:6687",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.512×55 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "kp_siguiente_rpe": {
  "html": "sha256:a1090e2155cc5f8da232d0b808be9e48ea38871bca76b5c97efd43988c9a408c:88968",
  "portals": "sha256:09d64344ca08edc727106d0bd9873d9a77f50474e533def50eced23675696ceb:6661",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.512×55 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "kp_siguiente_serie": {
  "html": "sha256:a1090e2155cc5f8da232d0b808be9e48ea38871bca76b5c97efd43988c9a408c:88968",
  "portals": "sha256:0a01ea09b041dd75ee8c7f9640c3603465a2635e6cbf287a8da96b51ed896395:6670",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.512×55 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "kp_cambia_a_rpe": {
  "html": "sha256:a1090e2155cc5f8da232d0b808be9e48ea38871bca76b5c97efd43988c9a408c:88968",
  "portals": "sha256:2bd804389cea4f7ac55cbf85264589924ab78e37ccc85bd57f214cd3df2c7386:6670",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.512×55 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "kp_cambia_a_reps": {
  "html": "sha256:a1090e2155cc5f8da232d0b808be9e48ea38871bca76b5c97efd43988c9a408c:88968",
  "portals": "sha256:772b564e6c8ba1feebde9d773067d66bf4e2bc1302fb68985767e64c8041f892:6696",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.512×55 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "kp_cierra_al_final": {
  "html": "sha256:a1090e2155cc5f8da232d0b808be9e48ea38871bca76b5c97efd43988c9a408c:88968",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.512×55 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "kp_cierra_con_escape": {
  "html": "sha256:a1090e2155cc5f8da232d0b808be9e48ea38871bca76b5c97efd43988c9a408c:88968",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.512×55 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "mover_abajo": {
  "html": "sha256:6d6f0eca4e71375447f3e9b980de154b6918f4dec4938c6b466848b4c2227a35:88851",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "mover_arriba": {
  "html": "sha256:4b9e91571f8e4872ba0eedbac99b2815cf7c02aeade1936ca23c91b6f47d0d61:88851",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "mover_miembro_de_superset_arriba": {
  "html": "sha256:6d6f0eca4e71375447f3e9b980de154b6918f4dec4938c6b466848b4c2227a35:88851",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "mover_miembro_de_superset_abajo": {
  "html": "sha256:4b9e91571f8e4872ba0eedbac99b2815cf7c02aeade1936ca23c91b6f47d0d61:88851",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "encadenar_plancha_dominadas": {
  "html": "sha256:1a0e67e06dd5e773327badcacd95f17de1b46b75c733f8a468c6ba0c4acef566:89886",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": "ss-1797260405000",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": "ss-1797260405000",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "desencadenar_plancha_dominadas": {
  "html": "sha256:4b9e91571f8e4872ba0eedbac99b2815cf7c02aeade1936ca23c91b6f47d0d61:88851",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "terminar_ejercicio": {
  "html": "sha256:c49b5f6721db92da6a6eda02790e6d36beaa5eb11bfb7c128fbd97c1b964ce62:88880",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": "+7s",
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "terminar_superset": {
  "html": "sha256:cda793ea5f30b09e3a37fc7cc22349515035a14144d810928a8f203468e30f71:88910",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": "+8s",
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": "+8s",
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": "+7s",
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "tipo_de_serie_siguiente": {
  "html": "sha256:d97f6914f2660bb170d97a40b42d0950f73ccf34faa8230a81cb0ea02d480cff:88997",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": "+8s",
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": "+8s",
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": "+7s",
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 warmup 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "descanso_siguiente": {
  "html": "sha256:38e3bc1fed8176ece4926a183558fc00d376ebdc9ef954a4fb1c4fd30c08ead9:88997",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 180,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": "+8s",
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": "+8s",
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": "+7s",
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 warmup 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "nota_ejercicio_abierta": {
  "html": "sha256:bb4245ba5894a6fcfe5c4b7307348c9cc7879a6cf4d1002388256743764be112:91878",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 180,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": "+8s",
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": "+8s",
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": "+7s",
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 warmup 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "nota_ejercicio_guardada": {
  "html": "sha256:3231146890a35964370d7e1edf688b74ce2ffefec6d1f5795a3c322975cdfa9e:88997",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 180,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": "+8s",
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": "+8s",
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": "+7s",
     "note": "Muñeca molesta",
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 warmup 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0,
  "dexie": "igual al store"
 },
 "picker_tipo_abierto": {
  "html": "sha256:438c54ce7266fa5a78d83442edd98e27d089782200fe8041a0c07d8f61fb7d1f:88966",
  "portals": "sha256:91eb890a4ca978c0fa9a9439481e75f40f054ff89b02e0e46b1a52c8c871de1e:2638",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "picker_tipo_elegido": {
  "html": "sha256:b8cc8f2593db48edda748bff939bfa0b02ecdb5858a33ec88ca3b4c5191f9078:88962",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "picker_medicion_abierto": {
  "html": "sha256:b8cc8f2593db48edda748bff939bfa0b02ecdb5858a33ec88ca3b4c5191f9078:88962",
  "portals": "sha256:3a378183b0b3d4e4ff7106b8ac176f164840250d20ecd6ef8d6d7387cadd3722:1573",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "picker_medicion_tiempo_abre_companero": {
  "html": "sha256:8bf199825f0e06c236eaeaac5706278d6513802ef5647486ae1a05ee60e02035:89116",
  "portals": "sha256:8a25f6ede0c62395bda47be811dea1f18538dc6a0ba0cde10db37993eb324b01:1576",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "picker_companero_elegido": {
  "html": "sha256:4c0501fc666e02cc8191ec5e2774291031beb38265741538869cc1d27b796a5f:89894",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "fin_origen_abierto": {
  "html": "sha256:4f2520f2321260faacec87214c52c33b5dddb17bcf4243bc8056a39a4855d25f:88946",
  "portals": "sha256:e4631f4d10212945b838189ed8cc6ab9d2723d70ca138508be9061fac5d08a15:3365",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 ✓ plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 ✓ plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "events": [
   {
    "seconds": 120,
    "exerciseName": "Dominadas",
    "next": "Dominadas · serie 2"
   },
   {
    "seconds": 120,
    "exerciseName": "Press Banca",
    "next": "Press Banca · serie 2"
   }
  ],
  "vibrate": 2
 },
 "fin_origen_actualizar_marcado": {
  "html": "sha256:4f2520f2321260faacec87214c52c33b5dddb17bcf4243bc8056a39a4855d25f:88946",
  "portals": "sha256:23638c5792766675c62cdb7fd29c6349b62b6f502979751d3180a3ccb27acfca:3364",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 ✓ plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 ✓ plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "fin_origen_confirmar_actualizando": {
  "html": "sha256:4f2520f2321260faacec87214c52c33b5dddb17bcf4243bc8056a39a4855d25f:88946",
  "portals": "sha256:23638c5792766675c62cdb7fd29c6349b62b6f502979751d3180a3ccb27acfca:3364",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 ✓ plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 ✓ plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "calls": [
   [
    "finish",
    "TORSO",
    {
     "updateRoutineId": "r-torso"
    },
    6
   ]
  ],
  "vibrate": 0
 },
 "fin_origen_confirmar_sin_actualizar": {
  "html": "sha256:b7f9e4a098593f07296188fb52f325d4c429d14be5f1591203ef17d165f7b7d8:88956",
  "portals": "sha256:d6d3ea83a2650a6f67792d2b9dcf62620ec5cf3e9fe2cc0bb689f2c54abc018a:3365",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 ✓ plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "events": [
   {
    "seconds": 120,
    "exerciseName": "Dominadas",
    "next": "Dominadas · serie 2"
   }
  ],
  "calls": [
   [
    "finish",
    "TORSO",
    false,
    6
   ]
  ],
  "vibrate": 1
 },
 "fin_origen_volver": {
  "html": "sha256:b7f9e4a098593f07296188fb52f325d4c429d14be5f1591203ef17d165f7b7d8:88956",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 ✓ plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "events": [
   {
    "seconds": 120,
    "exerciseName": "Dominadas",
    "next": "Dominadas · serie 2"
   }
  ],
  "vibrate": 1
 },
 "fin_origen_descartar": {
  "html": "sha256:b7f9e4a098593f07296188fb52f325d4c429d14be5f1591203ef17d165f7b7d8:88956",
  "portals": "sha256:d6d3ea83a2650a6f67792d2b9dcf62620ec5cf3e9fe2cc0bb689f2c54abc018a:3365",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 ✓ plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "calls": [
   [
    "discard"
   ]
  ],
  "vibrate": 0
 },
 "fin_libre_abierto": {
  "html": "sha256:c8066941f6c7fffdaa1ee78d8bb46ffea7a6622990984950bd1e1c785dba38e4:13604",
  "portals": "sha256:6b794b0df5b0ffc12d0a7827db59c60bb6c8a249b42fda35f671d94846e8ea51:2921",
  "store": {
   "id": "session-1797260400000",
   "name": "LIBRE",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e1"
   ],
   "exercises": [
    {
     "id": "e1",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 90,
     "finished": null,
     "sets": [
      "s1 normal 10×5 ✓",
      "s2 normal 10×5 ✓"
     ]
    }
   ]
  },
  "events": [
   {
    "seconds": 90,
    "exerciseName": "Dominadas",
    "next": "Dominadas · serie 2"
   },
   {
    "seconds": 90,
    "exerciseName": "Dominadas",
    "next": null
   }
  ],
  "vibrate": 2
 },
 "fin_libre_plantilla_nueva_conflicto": {
  "html": "sha256:c8066941f6c7fffdaa1ee78d8bb46ffea7a6622990984950bd1e1c785dba38e4:13604",
  "portals": "sha256:d3fb64f2109815669de94b3a6158b8b963bcc7d3487de61a6f7be334b5d6e39b:3421",
  "store": {
   "id": "session-1797260400000",
   "name": "LIBRE",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e1"
   ],
   "exercises": [
    {
     "id": "e1",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 90,
     "finished": null,
     "sets": [
      "s1 normal 10×5 ✓",
      "s2 normal 10×5 ✓"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "fin_libre_actualiza_existente": {
  "html": "sha256:c8066941f6c7fffdaa1ee78d8bb46ffea7a6622990984950bd1e1c785dba38e4:13604",
  "portals": "sha256:4c9eeb95c367d37c142dcb9c9ef4e2a4858d97cfa42d30e666d4e32bf5a5f960:3216",
  "store": {
   "id": "session-1797260400000",
   "name": "LIBRE",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e1"
   ],
   "exercises": [
    {
     "id": "e1",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 90,
     "finished": null,
     "sets": [
      "s1 normal 10×5 ✓",
      "s2 normal 10×5 ✓"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "fin_libre_confirmar_fusion": {
  "html": "sha256:c8066941f6c7fffdaa1ee78d8bb46ffea7a6622990984950bd1e1c785dba38e4:13604",
  "portals": "sha256:4c9eeb95c367d37c142dcb9c9ef4e2a4858d97cfa42d30e666d4e32bf5a5f960:3216",
  "store": {
   "id": "session-1797260400000",
   "name": "LIBRE",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e1"
   ],
   "exercises": [
    {
     "id": "e1",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 90,
     "finished": null,
     "sets": [
      "s1 normal 10×5 ✓",
      "s2 normal 10×5 ✓"
     ]
    }
   ]
  },
  "calls": [
   [
    "finish",
    "LIBRE",
    {
     "updateRoutineId": "r-libre"
    },
    1
   ]
  ],
  "vibrate": 0
 },
 "fin_libre_con_series_sin_marcar": {
  "html": "sha256:0ad6a044fc5a433ca5c1b83cd35ea37a36bda62a55e066ae61f70d50d67888ed:13614",
  "portals": "sha256:6cf39067122c592d34e3738d2fa4beb57e631a710fc08ff436fc81bec6856902:3536",
  "store": {
   "id": "session-1797260400000",
   "name": "LIBRE",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e1"
   ],
   "exercises": [
    {
     "id": "e1",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 90,
     "finished": null,
     "sets": [
      "s1 normal 10×5 ✓",
      "s2 normal 10×5 ·"
     ]
    }
   ]
  },
  "events": [
   {
    "seconds": 90,
    "exerciseName": "Dominadas",
    "next": "Dominadas · serie 2"
   }
  ],
  "vibrate": 1
 },
 "fin_libre_confirmar_plantilla_nueva": {
  "html": "sha256:0ad6a044fc5a433ca5c1b83cd35ea37a36bda62a55e066ae61f70d50d67888ed:13614",
  "portals": "sha256:70a863301d05e907b7ef07a3bffe191050f4e6b6d05bb16ad8f2018419961286:3535",
  "store": {
   "id": "session-1797260400000",
   "name": "LIBRE",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e1"
   ],
   "exercises": [
    {
     "id": "e1",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 90,
     "finished": null,
     "sets": [
      "s1 normal 10×5 ✓",
      "s2 normal 10×5 ·"
     ]
    }
   ]
  },
  "calls": [
   [
    "finish",
    "LIBRE",
    true,
    1
   ]
  ],
  "vibrate": 0
 },
 "fin_vacia_abierto": {
  "html": "sha256:438c54ce7266fa5a78d83442edd98e27d089782200fe8041a0c07d8f61fb7d1f:88966",
  "portals": "sha256:fb39689c08af4de9fb788a9683bd894abd3c2ff2f697aefdbc18cc9b32d081c3:2316",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "fin_vacia_descartar": {
  "html": "sha256:438c54ce7266fa5a78d83442edd98e27d089782200fe8041a0c07d8f61fb7d1f:88966",
  "portals": "sha256:fb39689c08af4de9fb788a9683bd894abd3c2ff2f697aefdbc18cc9b32d081c3:2316",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 · plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "calls": [
   [
    "discard"
   ]
  ],
  "vibrate": 0
 },
 "fin_origen_archivada": {
  "html": "sha256:b7f9e4a098593f07296188fb52f325d4c429d14be5f1591203ef17d165f7b7d8:88956",
  "portals": "sha256:50539cc5ed405e49f99d4a623a7b028ca632b63bd8944261bde663ad9d3c78e1:3787",
  "store": {
   "id": "session-1797260400000",
   "name": "TORSO",
   "routineId": "r-torso",
   "start": "+0s",
   "phase": [
    "imp-ex-1797260400000-0",
    "imp-ex-1797260400000-1",
    "imp-ex-1797260400000-2",
    "imp-ex-1797260400000-3",
    "imp-ex-1797260400000-4",
    "imp-ex-1797260400000-5"
   ],
   "exercises": [
    {
     "id": "imp-ex-1797260400000-0",
     "name": "Press Banca",
     "equipment": "barbell",
     "tag": "main_lift",
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 top 100×3 @8 · plan",
      "imp-set-1797260400000-1 back ×5 @8 · plan",
      "imp-set-1797260400000-2 back ×5 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-1",
     "name": "Extensión Tríceps Katana",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 18.25× · plan",
      "imp-set-1797260400000-1 normal 18.25× · plan",
      "imp-set-1797260400000-2 normal 18.25× · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-2",
     "name": "Curl Bayesiano",
     "equipment": "dumbbell",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 3,
     "sets": [
      "imp-set-1797260400000-0 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-1 normal 21.75×10 @8 · plan",
      "imp-set-1797260400000-2 normal 21.75×10 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-3",
     "name": "Laterales en Polea",
     "equipment": "cable",
     "tag": null,
     "ss": "ss-imported-1797260400000-0",
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 5×12 @8 · plan",
      "imp-set-1797260400000-1 normal 5×12 @8 · plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-4",
     "name": "Plancha",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal × · obj36s plan",
      "imp-set-1797260400000-1 normal × · obj36s plan"
     ]
    },
    {
     "id": "imp-ex-1797260400000-5",
     "name": "Dominadas",
     "equipment": "bodyweight",
     "tag": null,
     "ss": null,
     "rest": 120,
     "finished": null,
     "coachPlan": 2,
     "sets": [
      "imp-set-1797260400000-0 normal 12.5×5 @7 ✓ plan",
      "imp-set-1797260400000-1 normal 12.5×5 @7 · plan"
     ]
    }
   ]
  },
  "events": [
   {
    "seconds": 120,
    "exerciseName": "Dominadas",
    "next": "Dominadas · serie 2"
   }
  ],
  "vibrate": 1
 }
};
