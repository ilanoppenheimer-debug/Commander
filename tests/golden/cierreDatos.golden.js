// Capturado con CIERRE_OUT desde el diseño actual (ver tests/cierreDatos.test.js). No editar a mano.
export default {
 "libre": {
  "history": [
   {
    "blockIds": [],
    "completedAt": "2026-11-29T12:00:00.000Z",
    "durationSec": 2700,
    "exercises": [
     {
      "equipment": "barbell",
      "finishedAt": "2026-11-29T12:00:00.000Z",
      "id": "e1",
      "name": "Sentadilla",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "a",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "100"
       },
       {
        "completed": true,
        "id": "b",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "90"
       }
      ],
      "tag": "main_lift"
     }
    ],
    "historyId": "hist-1795953600000",
    "name": "LEGS",
    "routineId": null,
    "sessionNum": null,
    "startTime": "2026-11-29T11:15:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "routines": [],
  "trash": [],
  "backups": [
   "pre-data-sprint h0 r0",
   "session-completed h1 r0"
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "rechazos": []
 },
 "plantilla_de_origen": {
  "history": [
   {
    "blockIds": [],
    "completedAt": "2026-11-29T12:00:00.000Z",
    "durationSec": 2700,
    "exercises": [
     {
      "equipment": "barbell",
      "finishedAt": "2026-11-29T12:00:00.000Z",
      "id": "x1",
      "name": "Sentadilla",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "s1",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "85"
       },
       {
        "completed": true,
        "id": "s2",
        "reps": "6",
        "rpe": "",
        "type": "normal",
        "weight": "75"
       }
      ],
      "tag": "main_lift"
     }
    ],
    "historyId": "hist-1795953600000",
    "name": "TORSO",
    "routineId": "r-torso",
    "sessionNum": null,
    "startTime": "2026-11-29T11:15:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "routines": [
   {
    "archived": false,
    "exercises": [
     {
      "equipment": "barbell",
      "id": "x1",
      "name": "Sentadilla",
      "notes": "Nota del Coach",
      "restSeconds": 120,
      "sets": [
       {
        "completed": false,
        "id": "s1",
        "reps": 5,
        "rpe": "",
        "type": "normal",
        "weight": 80
       },
       {
        "completed": false,
        "id": "s2",
        "reps": 5,
        "rpe": "",
        "type": "normal",
        "weight": 70
       }
      ],
      "tag": "main_lift"
     }
    ],
    "id": "r-torso",
    "lastPerformed": "2026-11-29T12:00:00.000Z",
    "name": "TORSO",
    "routineId": "r-torso"
   }
  ],
  "trash": [],
  "backups": [
   "pre-data-sprint h0 r1",
   "session-completed h1 r1"
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:update",
   "backups:create(session-completed)"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "rechazos": []
 },
 "guardar_como_plantilla": {
  "history": [
   {
    "blockIds": [],
    "completedAt": "2026-11-29T12:00:00.000Z",
    "durationSec": 2700,
    "exercises": [
     {
      "equipment": "barbell",
      "finishedAt": "2026-11-29T12:00:00.000Z",
      "id": "e1",
      "name": "Sentadilla",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "a",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "100"
       },
       {
        "completed": true,
        "id": "b",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "90"
       }
      ],
      "tag": "main_lift"
     }
    ],
    "historyId": "hist-1795953600000",
    "name": "LEGS",
    "routineId": null,
    "sessionNum": null,
    "startTime": "2026-11-29T11:15:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "routines": [
   {
    "createdAt": "2026-11-29T12:00:00.000Z",
    "exercises": [
     {
      "equipment": "barbell",
      "id": "e1",
      "name": "Sentadilla",
      "restSeconds": 120,
      "sets": [
       {
        "completed": false,
        "id": "a",
        "reps": 0,
        "rpe": "",
        "type": "normal",
        "weight": 0
       },
       {
        "completed": false,
        "id": "b",
        "reps": 0,
        "rpe": "",
        "type": "normal",
        "weight": 0
       }
      ],
      "tag": "main_lift"
     }
    ],
    "id": "routine-1795953600000-s",
    "lastPerformed": "2026-11-29T12:00:00.000Z",
    "name": "LEGS",
    "routineId": "routine-1795953600000-s",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "trash": [],
  "backups": [
   "pre-data-sprint h0 r0",
   "session-completed h1 r1"
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:create",
   "backups:create(session-completed)"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "rechazos": []
 },
 "actualizar_plantilla": {
  "history": [
   {
    "blockIds": [],
    "completedAt": "2026-11-29T12:00:00.000Z",
    "durationSec": 2700,
    "exercises": [
     {
      "equipment": "barbell",
      "finishedAt": "2026-11-29T12:00:00.000Z",
      "id": "x1",
      "name": "Sentadilla",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "s1",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "85"
       },
       {
        "completed": true,
        "id": "s2",
        "reps": "6",
        "rpe": "",
        "type": "normal",
        "weight": "75"
       }
      ],
      "tag": "main_lift"
     }
    ],
    "historyId": "hist-1795953600000",
    "name": "TORSO",
    "routineId": "r-torso",
    "sessionNum": null,
    "startTime": "2026-11-29T11:15:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "routines": [
   {
    "archived": false,
    "exercises": [
     {
      "equipment": "barbell",
      "id": "x1",
      "name": "Sentadilla",
      "notes": "Nota del Coach",
      "restSeconds": 120,
      "sets": [
       {
        "completed": false,
        "id": "s1",
        "reps": 5,
        "rpe": "",
        "type": "normal",
        "weight": 85
       },
       {
        "completed": false,
        "id": "s2",
        "reps": 6,
        "rpe": "",
        "type": "normal",
        "weight": 75
       }
      ],
      "tag": "main_lift"
     }
    ],
    "id": "r-torso",
    "lastPerformed": "2026-11-29T12:00:00.000Z",
    "lastUpdatedAt": "2026-11-29T12:00:00.000Z",
    "name": "TORSO",
    "routineId": "r-torso"
   }
  ],
  "trash": [],
  "backups": [
   "pre-data-sprint h0 r1",
   "pre-routine-update-from-session h1 r1",
   "session-completed h1 r1"
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:update",
   "backups:create(pre-routine-update-from-session)",
   "routines:update",
   "backups:create(session-completed)"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "rechazos": []
 },
 "actualizar_plantilla_superset_roto": {
  "history": [
   {
    "blockIds": [],
    "completedAt": "2026-11-29T12:00:00.000Z",
    "durationSec": 2700,
    "exercises": [
     {
      "equipment": "barbell",
      "id": "x1",
      "name": "Sentadilla",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "s1",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "85"
       }
      ],
      "tag": "main_lift"
     },
     {
      "equipment": "barbell",
      "finishedAt": "2026-11-29T12:00:00.000Z",
      "id": "n1",
      "name": "Curl",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "c1",
        "reps": "10",
        "rpe": "",
        "type": "normal",
        "weight": "20"
       }
      ],
      "supersetId": null,
      "tag": "main_lift"
     }
    ],
    "historyId": "hist-1795953600000",
    "name": "TORSO",
    "routineId": "r-torso",
    "sessionNum": null,
    "startTime": "2026-11-29T11:15:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "routines": [
   {
    "archived": false,
    "exercises": [
     {
      "equipment": "barbell",
      "id": "x1",
      "name": "Sentadilla",
      "notes": "Nota del Coach",
      "restSeconds": 120,
      "sets": [
       {
        "completed": false,
        "id": "s1",
        "reps": 5,
        "rpe": "",
        "type": "normal",
        "weight": 85
       },
       {
        "completed": false,
        "id": "s2",
        "reps": 5,
        "rpe": "",
        "type": "normal",
        "weight": 70
       }
      ],
      "tag": "main_lift"
     },
     {
      "equipment": "barbell",
      "id": "n1",
      "name": "Curl",
      "restSeconds": 120,
      "sets": [
       {
        "completed": false,
        "id": "c1",
        "reps": 10,
        "rpe": "",
        "type": "normal",
        "weight": 20
       }
      ],
      "supersetId": null,
      "tag": "main_lift"
     }
    ],
    "id": "r-torso",
    "lastPerformed": "2026-11-29T12:00:00.000Z",
    "lastUpdatedAt": "2026-11-29T12:00:00.000Z",
    "name": "TORSO",
    "routineId": "r-torso"
   }
  ],
  "trash": [],
  "backups": [
   "pre-data-sprint h0 r1",
   "pre-routine-update-from-session h1 r1",
   "session-completed h1 r1"
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:update",
   "backups:create(pre-routine-update-from-session)",
   "routines:update",
   "backups:create(session-completed)"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "rechazos": []
 },
 "series_sin_marcar": {
  "history": [
   {
    "blockIds": [],
    "completedAt": "2026-11-29T12:00:00.000Z",
    "durationSec": 2700,
    "exercises": [
     {
      "equipment": "barbell",
      "finishedAt": "2026-11-29T12:00:00.000Z",
      "id": "e1",
      "name": "Sentadilla",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "a",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "100"
       }
      ],
      "tag": "main_lift"
     }
    ],
    "historyId": "hist-1795953600000",
    "name": "LEGS",
    "routineId": null,
    "sessionNum": null,
    "startTime": "2026-11-29T11:15:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "routines": [],
  "trash": [],
  "backups": [
   "pre-data-sprint h0 r0",
   "session-completed h1 r0"
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "rechazos": []
 },
 "ejercicio_cortado": {
  "history": [
   {
    "blockIds": [],
    "completedAt": "2026-11-29T12:00:00.000Z",
    "durationSec": 2700,
    "exercises": [
     {
      "equipment": "barbell",
      "finishedAt": "2026-11-29T11:30:00.000Z",
      "id": "e1",
      "name": "Sentadilla",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "a",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "100"
       }
      ],
      "tag": "main_lift"
     },
     {
      "equipment": "barbell",
      "finishedAt": "2026-11-29T12:00:00.000Z",
      "id": "e2",
      "name": "Remo",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "c",
        "reps": "8",
        "rpe": "",
        "type": "normal",
        "weight": "60"
       }
      ],
      "tag": "main_lift"
     }
    ],
    "historyId": "hist-1795953600000",
    "name": "LEGS",
    "routineId": null,
    "sessionNum": null,
    "startTime": "2026-11-29T11:15:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "routines": [],
  "trash": [],
  "backups": [
   "pre-data-sprint h0 r0",
   "session-completed h1 r0"
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "rechazos": []
 },
 "superset": {
  "history": [
   {
    "blockIds": [],
    "completedAt": "2026-11-29T12:00:00.000Z",
    "durationSec": 2700,
    "exercises": [
     {
      "equipment": "barbell",
      "id": "e1",
      "name": "Sentadilla",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "a",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "100"
       }
      ],
      "supersetId": null,
      "tag": "main_lift"
     },
     {
      "equipment": "barbell",
      "finishedAt": "2026-11-29T12:00:00.000Z",
      "id": "e3",
      "name": "Press Banca",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "c",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "80"
       }
      ],
      "supersetId": "B",
      "tag": "main_lift"
     },
     {
      "equipment": "barbell",
      "finishedAt": "2026-11-29T12:00:00.000Z",
      "id": "e4",
      "name": "Dominadas",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "d",
        "reps": "8",
        "rpe": "",
        "type": "normal",
        "weight": "0"
       }
      ],
      "supersetId": "B",
      "tag": "main_lift"
     }
    ],
    "historyId": "hist-1795953600000",
    "name": "LEGS",
    "routineId": null,
    "sessionNum": null,
    "startTime": "2026-11-29T11:15:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "routines": [],
  "trash": [],
  "backups": [
   "pre-data-sprint h0 r0",
   "session-completed h1 r0"
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "rechazos": []
 },
 "tiempo": {
  "history": [
   {
    "blockIds": [],
    "completedAt": "2026-11-29T12:00:00.000Z",
    "durationSec": 2700,
    "exercises": [
     {
      "equipment": "bodyweight",
      "finishedAt": "2026-11-29T12:00:00.000Z",
      "id": "t1",
      "name": "Plancha",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "goalSeconds": 50,
        "id": "a",
        "reps": "",
        "rpe": "",
        "seconds": 45,
        "targetSeconds": 60,
        "type": "normal",
        "weight": ""
       },
       {
        "completed": true,
        "id": "b",
        "reps": "",
        "rpe": "",
        "seconds": 70,
        "type": "normal",
        "weight": ""
       }
      ],
      "tag": "core"
     }
    ],
    "historyId": "hist-1795953600000",
    "name": "CORE",
    "routineId": null,
    "sessionNum": null,
    "startTime": "2026-11-29T11:15:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "routines": [],
  "trash": [],
  "backups": [
   "pre-data-sprint h0 r0",
   "session-completed h1 r0"
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "rechazos": []
 },
 "tiempo_como_plantilla": {
  "history": [
   {
    "blockIds": [],
    "completedAt": "2026-11-29T12:00:00.000Z",
    "durationSec": 2700,
    "exercises": [
     {
      "equipment": "bodyweight",
      "finishedAt": "2026-11-29T12:00:00.000Z",
      "id": "t1",
      "name": "Plancha",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "goalSeconds": 50,
        "id": "a",
        "reps": "",
        "rpe": "",
        "seconds": 45,
        "targetSeconds": 60,
        "type": "normal",
        "weight": ""
       },
       {
        "completed": true,
        "id": "b",
        "reps": "",
        "rpe": "",
        "seconds": 70,
        "type": "normal",
        "weight": ""
       }
      ],
      "tag": "core"
     }
    ],
    "historyId": "hist-1795953600000",
    "name": "CORE",
    "routineId": null,
    "sessionNum": null,
    "startTime": "2026-11-29T11:15:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "routines": [
   {
    "createdAt": "2026-11-29T12:00:00.000Z",
    "exercises": [
     {
      "equipment": "bodyweight",
      "id": "t1",
      "name": "Plancha",
      "restSeconds": 120,
      "sets": [
       {
        "completed": false,
        "id": "a",
        "reps": 0,
        "rpe": "",
        "targetSeconds": 60,
        "type": "normal",
        "weight": 0
       },
       {
        "completed": false,
        "id": "b",
        "reps": 0,
        "rpe": "",
        "type": "normal",
        "weight": 0
       },
       {
        "completed": false,
        "id": "c",
        "reps": 0,
        "rpe": "",
        "targetSeconds": 60,
        "type": "normal",
        "weight": 0
       }
      ],
      "tag": "core"
     }
    ],
    "id": "routine-1795953600000-s",
    "lastPerformed": "2026-11-29T12:00:00.000Z",
    "name": "CORE",
    "routineId": "routine-1795953600000-s",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "trash": [],
  "backups": [
   "pre-data-sprint h0 r0",
   "session-completed h1 r1"
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:create",
   "backups:create(session-completed)"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "rechazos": []
 },
 "duracion_guardar_asi": {
  "history": [
   {
    "blockIds": [],
    "completedAt": "2026-11-29T12:00:00.000Z",
    "durationSec": 57600,
    "exercises": [
     {
      "equipment": "barbell",
      "finishedAt": "2026-11-29T12:00:00.000Z",
      "id": "e1",
      "name": "Sentadilla",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "a",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "100"
       },
       {
        "completed": true,
        "id": "b",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "90"
       }
      ],
      "tag": "main_lift"
     }
    ],
    "historyId": "hist-1795953600000",
    "name": "LEGS",
    "routineId": null,
    "sessionNum": null,
    "startTime": "2026-11-28T20:00:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "routines": [],
  "trash": [],
  "backups": [
   "pre-data-sprint h0 r0",
   "session-completed h1 r0"
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "rechazos": []
 },
 "duracion_sin_registrar": {
  "history": [
   {
    "blockIds": [],
    "completedAt": "2026-11-29T12:00:00.000Z",
    "exercises": [
     {
      "equipment": "barbell",
      "finishedAt": "2026-11-29T12:00:00.000Z",
      "id": "e1",
      "name": "Sentadilla",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "a",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "100"
       },
       {
        "completed": true,
        "id": "b",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "90"
       }
      ],
      "tag": "main_lift"
     }
    ],
    "historyId": "hist-1795953600000",
    "name": "LEGS",
    "routineId": null,
    "sessionNum": null,
    "startTime": "2026-11-28T20:00:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "routines": [],
  "trash": [],
  "backups": [
   "pre-data-sprint h0 r0",
   "session-completed h1 r0"
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "rechazos": []
 },
 "duracion_corregida": {
  "history": [
   {
    "blockIds": [],
    "completedAt": "2026-11-29T12:00:00.000Z",
    "durationSec": 3300,
    "exercises": [
     {
      "equipment": "barbell",
      "finishedAt": "2026-11-29T12:00:00.000Z",
      "id": "e1",
      "name": "Sentadilla",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "a",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "100"
       },
       {
        "completed": true,
        "id": "b",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "90"
       }
      ],
      "tag": "main_lift"
     }
    ],
    "historyId": "hist-1795953600000",
    "name": "LEGS",
    "routineId": null,
    "sessionNum": null,
    "startTime": "2026-11-28T20:00:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "routines": [],
  "trash": [],
  "backups": [
   "pre-data-sprint h0 r0",
   "session-completed h1 r0"
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "rechazos": []
 },
 "duracion_corregida_con_plantilla": {
  "history": [
   {
    "blockIds": [],
    "completedAt": "2026-11-29T12:00:00.000Z",
    "durationSec": 3300,
    "exercises": [
     {
      "equipment": "barbell",
      "finishedAt": "2026-11-29T12:00:00.000Z",
      "id": "x1",
      "name": "Sentadilla",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "s1",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "85"
       },
       {
        "completed": true,
        "id": "s2",
        "reps": "6",
        "rpe": "",
        "type": "normal",
        "weight": "75"
       }
      ],
      "tag": "main_lift"
     }
    ],
    "historyId": "hist-1795953600000",
    "name": "TORSO",
    "routineId": "r-torso",
    "sessionNum": null,
    "startTime": "2026-11-28T20:00:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "routines": [
   {
    "archived": false,
    "exercises": [
     {
      "equipment": "barbell",
      "id": "x1",
      "name": "Sentadilla",
      "notes": "Nota del Coach",
      "restSeconds": 120,
      "sets": [
       {
        "completed": false,
        "id": "s1",
        "reps": 5,
        "rpe": "",
        "type": "normal",
        "weight": 85
       },
       {
        "completed": false,
        "id": "s2",
        "reps": 6,
        "rpe": "",
        "type": "normal",
        "weight": 75
       }
      ],
      "tag": "main_lift"
     }
    ],
    "id": "r-torso",
    "lastPerformed": "2026-11-29T12:00:00.000Z",
    "lastUpdatedAt": "2026-11-29T12:00:00.000Z",
    "name": "TORSO",
    "routineId": "r-torso"
   }
  ],
  "trash": [],
  "backups": [
   "pre-data-sprint h0 r1",
   "pre-routine-update-from-session h1 r1",
   "session-completed h1 r1"
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:update",
   "backups:create(pre-routine-update-from-session)",
   "routines:update",
   "backups:create(session-completed)"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "rechazos": []
 },
 "bloques_ilegibles_guardar_sin_bloque": {
  "history": [
   {
    "blockIds": [],
    "completedAt": "2026-11-29T12:00:00.000Z",
    "durationSec": 2700,
    "exercises": [
     {
      "equipment": "barbell",
      "finishedAt": "2026-11-29T12:00:00.000Z",
      "id": "e1",
      "name": "Sentadilla",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "a",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "100"
       },
       {
        "completed": true,
        "id": "b",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "90"
       }
      ],
      "tag": "main_lift"
     }
    ],
    "historyId": "hist-1795953600000",
    "name": "LEGS",
    "routineId": null,
    "sessionNum": null,
    "startTime": "2026-11-29T11:15:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "routines": [],
  "trash": [],
  "backups": [
   "pre-data-sprint h0 r0",
   "session-completed h1 r0"
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "rechazos": []
 },
 "bloques_ilegibles_volver": {
  "history": [],
  "routines": [],
  "trash": [],
  "backups": [
   "pre-data-sprint h0 r0"
  ],
  "writes": [
   "backups:create(pre-data-sprint)"
  ],
  "drive": [],
  "sesionAbierta": true,
  "rechazos": []
 },
 "falla_a_mitad": {
  "history": [
   {
    "blockIds": [],
    "completedAt": "2026-11-29T12:00:00.000Z",
    "durationSec": 2700,
    "exercises": [
     {
      "equipment": "barbell",
      "finishedAt": "2026-11-29T12:00:00.000Z",
      "id": "x1",
      "name": "Sentadilla",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "s1",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "85"
       },
       {
        "completed": true,
        "id": "s2",
        "reps": "6",
        "rpe": "",
        "type": "normal",
        "weight": "75"
       }
      ],
      "tag": "main_lift"
     }
    ],
    "historyId": "hist-1795953600000",
    "name": "TORSO",
    "routineId": "r-torso",
    "sessionNum": null,
    "startTime": "2026-11-29T11:15:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "routines": [
   {
    "archived": false,
    "exercises": [
     {
      "equipment": "barbell",
      "id": "x1",
      "name": "Sentadilla",
      "notes": "Nota del Coach",
      "restSeconds": 120,
      "sets": [
       {
        "completed": false,
        "id": "s1",
        "reps": 5,
        "rpe": "",
        "type": "normal",
        "weight": 80
       },
       {
        "completed": false,
        "id": "s2",
        "reps": 5,
        "rpe": "",
        "type": "normal",
        "weight": 70
       }
      ],
      "tag": "main_lift"
     }
    ],
    "id": "r-torso",
    "lastPerformed": "2026-11-29T12:00:00.000Z",
    "name": "TORSO",
    "routineId": "r-torso"
   }
  ],
  "trash": [],
  "backups": [
   "pre-data-sprint h0 r1",
   "pre-routine-update-from-session h1 r1"
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:update",
   "backups:create(pre-routine-update-from-session)",
   "routines:update"
  ],
  "drive": [],
  "sesionAbierta": true,
  "rechazos": [
   "fallo inyectado"
  ]
 },
 "falla_a_mitad_y_reintento": {
  "history": [
   {
    "blockIds": [],
    "completedAt": "2026-11-29T12:00:05.000Z",
    "durationSec": 2705,
    "exercises": [
     {
      "equipment": "barbell",
      "finishedAt": "2026-11-29T12:00:05.000Z",
      "id": "x1",
      "name": "Sentadilla",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "s1",
        "reps": "5",
        "rpe": "",
        "type": "normal",
        "weight": "85"
       },
       {
        "completed": true,
        "id": "s2",
        "reps": "6",
        "rpe": "",
        "type": "normal",
        "weight": "75"
       }
      ],
      "tag": "main_lift"
     }
    ],
    "historyId": "hist-1795953600000",
    "name": "TORSO",
    "routineId": "r-torso",
    "sessionNum": null,
    "startTime": "2026-11-29T11:15:00.000Z",
    "updatedAt": "2026-11-29T12:00:05.000Z"
   }
  ],
  "routines": [
   {
    "archived": false,
    "exercises": [
     {
      "equipment": "barbell",
      "id": "x1",
      "name": "Sentadilla",
      "notes": "Nota del Coach",
      "restSeconds": 120,
      "sets": [
       {
        "completed": false,
        "id": "s1",
        "reps": 5,
        "rpe": "",
        "type": "normal",
        "weight": 85
       },
       {
        "completed": false,
        "id": "s2",
        "reps": 6,
        "rpe": "",
        "type": "normal",
        "weight": 75
       }
      ],
      "tag": "main_lift"
     }
    ],
    "id": "r-torso",
    "lastPerformed": "2026-11-29T12:00:05.000Z",
    "lastUpdatedAt": "2026-11-29T12:00:05.000Z",
    "name": "TORSO",
    "routineId": "r-torso"
   }
  ],
  "trash": [],
  "backups": [
   "pre-data-sprint h0 r1",
   "pre-routine-update-from-session h1 r1",
   "pre-data-sprint h1 r1",
   "pre-routine-update-from-session h1 r1",
   "session-completed h1 r1"
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:update",
   "backups:create(pre-routine-update-from-session)",
   "routines:update",
   "backups:create(pre-data-sprint)",
   "backups:delete",
   "history:update",
   "routines:update",
   "backups:create(pre-routine-update-from-session)",
   "backups:delete",
   "routines:update",
   "backups:create(session-completed)"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "rechazos": [
   "fallo inyectado"
  ]
 }
};
