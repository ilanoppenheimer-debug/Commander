// Golden de lo que escribe el cierre de sesión, capturado de App.jsx ANTES de moverlo a un hook en E8 (main en 55f4b84).
// Estado final (history, routines, settings, trash, blocks), backups (trigger, filas por tabla y sha256 del snapshot), secuencia de
// escrituras, llamadas a Drive, sesión abierta o no, rechazos no manejados y el HTML del banner/encabezado (como huella sha256).
// Datos sintéticos; fecha fija.
export default {
 "libre_guardar": {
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
        "type": "top",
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
  "settings": [],
  "trash": [],
  "blocks": [],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     0,
     0,
     0,
     0
    ],
    "sha": "6efc7a64fa988ce07d8f4068b9c9207c329158e669465c365a0a8c7aa436f513"
   },
   {
    "trigger": "session-completed",
    "filas": [
     1,
     0,
     0,
     0,
     0
    ],
    "sha": "99abbe8e511b70dd618990a7e4c9b45f5a32fbcc98e2744a90a15c77bcd911ef"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión Finalizada Exitosamente",
  "banner": "sha256:7807037a8992080f6fd23d80a34c7870e36992ffd19373e6e838d59f0c9e2bbc:953",
  "header": "sha256:4a2c74850d451f4e5ac8cf4f6b1718630524472296d6d8eb9664a1b5ddd11ab1:2074",
  "rechazos": []
 },
 "libre_plantilla_nueva": {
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
        "type": "top",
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
        "type": "top",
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
    "id": "routine-1795953600000",
    "lastPerformed": "2026-11-29T12:00:00.000Z",
    "name": "LEGS",
    "routineId": "routine-1795953600000",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "settings": [],
  "trash": [],
  "blocks": [],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     0,
     0,
     0,
     0
    ],
    "sha": "fd013b673f27594f6a7306427cc3336354009298a3fe170f65529a2ae7a61836"
   },
   {
    "trigger": "session-completed",
    "filas": [
     1,
     1,
     0,
     0,
     0
    ],
    "sha": "050db2a543654dd06f719a71454339a251c4f53bfc7dfef2fd065b03c8b4cfc7"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:create",
   "backups:create(session-completed)",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión Finalizada Exitosamente",
  "banner": "sha256:7807037a8992080f6fd23d80a34c7870e36992ffd19373e6e838d59f0c9e2bbc:953",
  "header": "sha256:4a2c74850d451f4e5ac8cf4f6b1718630524472296d6d8eb9664a1b5ddd11ab1:2074",
  "rechazos": []
 },
 "libre_plantilla_conflicto_actualizar": {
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
        "type": "top",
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
        "type": "top",
        "weight": 100
       },
       {
        "completed": false,
        "id": "s2",
        "reps": 5,
        "rpe": "",
        "type": "normal",
        "weight": 90
       }
      ],
      "tag": "main_lift"
     }
    ],
    "id": "r-legs",
    "lastPerformed": "2026-11-29T12:00:00.000Z",
    "lastUpdatedAt": "2026-11-29T12:00:00.000Z",
    "name": "LEGS",
    "routineId": "r-legs"
   }
  ],
  "settings": [],
  "trash": [],
  "blocks": [],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     1,
     0,
     0,
     0
    ],
    "sha": "f0d0863f43b3224fd2910f071b2db00f15eaae3fd4c6d69b305fce5224080b60"
   },
   {
    "trigger": "pre-routine-update-from-session",
    "filas": [
     1,
     1,
     0,
     0,
     0
    ],
    "sha": "7d3fdcf3d73f5b5c5e94842a2a19cfbe0e64a5fa003f0605fe7aa3be4a767302"
   },
   {
    "trigger": "session-completed",
    "filas": [
     1,
     1,
     0,
     0,
     0
    ],
    "sha": "cefdd93a580cb51798c4caedb3c72288abf32e08ecfe081702c1c96031a2a98d"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:update",
   "backups:create(pre-routine-update-from-session)",
   "routines:update",
   "backups:create(session-completed)",
   "backups:delete",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión Finalizada Exitosamente",
  "banner": "sha256:7807037a8992080f6fd23d80a34c7870e36992ffd19373e6e838d59f0c9e2bbc:953",
  "header": "sha256:4a2c74850d451f4e5ac8cf4f6b1718630524472296d6d8eb9664a1b5ddd11ab1:2074",
  "rechazos": []
 },
 "plantilla_sin_actualizar": {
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
        "type": "top",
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
        "type": "top",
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
  "settings": [],
  "trash": [],
  "blocks": [],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     1,
     0,
     0,
     0
    ],
    "sha": "0940b484311f554873a34793badea90c2eeca551744ea4b7a09e0b0f8c13714e"
   },
   {
    "trigger": "session-completed",
    "filas": [
     1,
     1,
     0,
     0,
     0
    ],
    "sha": "e770a028f08cf555cd6cda9af1cc9aa59d40bb5d855a629567a34dbef5ce6db5"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:update",
   "backups:create(session-completed)",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión Finalizada Exitosamente",
  "banner": "sha256:7807037a8992080f6fd23d80a34c7870e36992ffd19373e6e838d59f0c9e2bbc:953",
  "header": "sha256:4a2c74850d451f4e5ac8cf4f6b1718630524472296d6d8eb9664a1b5ddd11ab1:2074",
  "rechazos": []
 },
 "plantilla_actualizar": {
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
        "type": "top",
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
        "type": "top",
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
  "settings": [],
  "trash": [],
  "blocks": [],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     1,
     0,
     0,
     0
    ],
    "sha": "af04d271ea85d600683595e4e8141a484663826383b56c436a9aeb4f61e3be97"
   },
   {
    "trigger": "pre-routine-update-from-session",
    "filas": [
     1,
     1,
     0,
     0,
     0
    ],
    "sha": "34264c3692b73d72d51047842ced84b7f5bee6188002e0c29d163dfc388c78c0"
   },
   {
    "trigger": "session-completed",
    "filas": [
     1,
     1,
     0,
     0,
     0
    ],
    "sha": "fc68f29b34c7fc495d3c8b5e7c5a57b1a98ae8996e6652c7f4b4b69b4d8a09ef"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:update",
   "backups:create(pre-routine-update-from-session)",
   "routines:update",
   "backups:create(session-completed)",
   "backups:delete",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión Finalizada Exitosamente",
  "banner": "sha256:7807037a8992080f6fd23d80a34c7870e36992ffd19373e6e838d59f0c9e2bbc:953",
  "header": "sha256:4a2c74850d451f4e5ac8cf4f6b1718630524472296d6d8eb9664a1b5ddd11ab1:2074",
  "rechazos": []
 },
 "poda_series": {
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
        "type": "top",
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
  "settings": [],
  "trash": [],
  "blocks": [],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     0,
     0,
     0,
     0
    ],
    "sha": "c824d9e47b84de99a4ebfd15a30c55a66e98c63a2be0c3aefcf77aec86700512"
   },
   {
    "trigger": "session-completed",
    "filas": [
     1,
     0,
     0,
     0,
     0
    ],
    "sha": "624da32c889427516d579308c503d708e89d09076710a07d8de64e3266d2755a"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión Finalizada Exitosamente",
  "banner": "sha256:7807037a8992080f6fd23d80a34c7870e36992ffd19373e6e838d59f0c9e2bbc:953",
  "header": "sha256:4a2c74850d451f4e5ac8cf4f6b1718630524472296d6d8eb9664a1b5ddd11ab1:2074",
  "rechazos": []
 },
 "superset_poda": {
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
  "settings": [],
  "trash": [],
  "blocks": [],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     0,
     0,
     0,
     0
    ],
    "sha": "30d0ff82125411f58c390919201c25c3cf4afe88063fa53c7f267e2a13a9265d"
   },
   {
    "trigger": "session-completed",
    "filas": [
     1,
     0,
     0,
     0,
     0
    ],
    "sha": "592c0e59129335ff2a030726df8f2bb9b78ea53e72684280af9678423956f0ab"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión Finalizada Exitosamente",
  "banner": "sha256:7807037a8992080f6fd23d80a34c7870e36992ffd19373e6e838d59f0c9e2bbc:953",
  "header": "sha256:4a2c74850d451f4e5ac8cf4f6b1718630524472296d6d8eb9664a1b5ddd11ab1:2074",
  "rechazos": []
 },
 "descartar_con_series": {
  "history": [],
  "routines": [],
  "settings": [],
  "trash": [],
  "blocks": [],
  "backups": [],
  "writes": [
   "settings:delete"
  ],
  "drive": [],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Sesión descartada.",
  "banner": "(no está)",
  "header": "sha256:b4de39afd3ab92efb796b75a3d7db5ac2c2d6c89103ebf6fd8e82d41aa291986:2059",
  "rechazos": []
 },
 "sesion_vacia": {
  "history": [],
  "routines": [],
  "settings": [],
  "trash": [],
  "blocks": [],
  "backups": [],
  "writes": [
   "settings:delete"
  ],
  "drive": [],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Sesión descartada.",
  "banner": "(no está)",
  "header": "sha256:b4de39afd3ab92efb796b75a3d7db5ac2c2d6c89103ebf6fd8e82d41aa291986:2059",
  "rechazos": []
 },
 "duracion_mantener": {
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
        "type": "top",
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
  "settings": [],
  "trash": [],
  "blocks": [],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     0,
     0,
     0,
     0
    ],
    "sha": "5d2249147ca8c818b38ad8a15aa11be7b4c5eebdcb06dac4835d0efd3d32b5b5"
   },
   {
    "trigger": "session-completed",
    "filas": [
     1,
     0,
     0,
     0,
     0
    ],
    "sha": "d44c9a8b029c3c525c24bba56b93852d62ccbe6612af6212252d76b831d6ac56"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión Finalizada Exitosamente",
  "banner": "sha256:7807037a8992080f6fd23d80a34c7870e36992ffd19373e6e838d59f0c9e2bbc:953",
  "header": "sha256:4a2c74850d451f4e5ac8cf4f6b1718630524472296d6d8eb9664a1b5ddd11ab1:2074",
  "rechazos": []
 },
 "duracion_descartar": {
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
        "type": "top",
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
  "settings": [],
  "trash": [],
  "blocks": [],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     0,
     0,
     0,
     0
    ],
    "sha": "c9042682287ed9665037ae1bf2a2eb2b1a485db6a4ccff21e87c150c44dcba4c"
   },
   {
    "trigger": "session-completed",
    "filas": [
     1,
     0,
     0,
     0,
     0
    ],
    "sha": "49a55976327d3711e52ff50bd14422fc87727dd04770112ce2fb2a65a7f69ed9"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión Finalizada Exitosamente",
  "banner": "sha256:7807037a8992080f6fd23d80a34c7870e36992ffd19373e6e838d59f0c9e2bbc:953",
  "header": "sha256:4a2c74850d451f4e5ac8cf4f6b1718630524472296d6d8eb9664a1b5ddd11ab1:2074",
  "rechazos": []
 },
 "duracion_corregir": {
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
        "type": "top",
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
  "settings": [],
  "trash": [],
  "blocks": [],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     0,
     0,
     0,
     0
    ],
    "sha": "82a74652c866335b7fa3fc55d8c76055376b93f98372a6f35aa93e17467a7671"
   },
   {
    "trigger": "session-completed",
    "filas": [
     1,
     0,
     0,
     0,
     0
    ],
    "sha": "cf36d5737dcfa4ce03f07c95d92d6176f0fadf9cf1755b3a6721ad2b4819332e"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión Finalizada Exitosamente",
  "banner": "sha256:7807037a8992080f6fd23d80a34c7870e36992ffd19373e6e838d59f0c9e2bbc:953",
  "header": "sha256:4a2c74850d451f4e5ac8cf4f6b1718630524472296d6d8eb9664a1b5ddd11ab1:2074",
  "rechazos": []
 },
 "bloques": {
  "history": [
   {
    "blockIds": [
     "b1"
    ],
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
        "type": "top",
        "weight": "100"
       }
      ],
      "tag": "main_lift"
     },
     {
      "equipment": "barbell",
      "finishedAt": "2026-11-29T12:00:00.000Z",
      "id": "e2",
      "name": "Ejercicio raro",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "b",
        "reps": "10",
        "rpe": "",
        "type": "normal",
        "weight": "10"
       }
      ]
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
  "settings": [],
  "trash": [],
  "blocks": [
   {
    "appliesTo": [
     "main_lift"
    ],
    "id": "b1",
    "name": "Bloque b1",
    "startedAt": "2026-11-01T00:00:00Z",
    "status": "active"
   },
   {
    "appliesTo": [
     "isolation"
    ],
    "id": "b2",
    "name": "Bloque b2",
    "startedAt": "2026-11-01T00:00:00Z",
    "status": "active"
   },
   {
    "appliesTo": [
     "secondary"
    ],
    "id": "b3",
    "name": "Bloque b3",
    "startedAt": "2026-11-01T00:00:00Z",
    "status": "active"
   }
  ],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     0,
     0,
     3,
     0
    ],
    "sha": "33a6d6e33aac3b03a92d8e99524e99199ec17c4f60468cba7b74258d13093fdc"
   },
   {
    "trigger": "session-completed",
    "filas": [
     1,
     0,
     0,
     3,
     0
    ],
    "sha": "f34ae1388099e68dbb601d7276545b4c3e404494b6c7a9316b7662499d474278"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión finalizada — 1 ejercicio sin tag, no cuentan para la atribución al bloque",
  "banner": "sha256:7807037a8992080f6fd23d80a34c7870e36992ffd19373e6e838d59f0c9e2bbc:953",
  "header": "sha256:4a2c74850d451f4e5ac8cf4f6b1718630524472296d6d8eb9664a1b5ddd11ab1:2074",
  "rechazos": []
 },
 "bloques_varios": {
  "history": [
   {
    "blockIds": [
     "b1",
     "b3"
    ],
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
        "type": "top",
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
        "id": "b",
        "reps": "8",
        "rpe": "",
        "type": "normal",
        "weight": "60"
       }
      ],
      "tag": "secondary"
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
  "settings": [],
  "trash": [],
  "blocks": [
   {
    "appliesTo": [
     "main_lift"
    ],
    "id": "b1",
    "name": "Bloque b1",
    "startedAt": "2026-11-01T00:00:00Z",
    "status": "active"
   },
   {
    "appliesTo": [
     "isolation"
    ],
    "id": "b2",
    "name": "Bloque b2",
    "startedAt": "2026-11-01T00:00:00Z",
    "status": "active"
   },
   {
    "appliesTo": [
     "secondary"
    ],
    "id": "b3",
    "name": "Bloque b3",
    "startedAt": "2026-11-01T00:00:00Z",
    "status": "active"
   }
  ],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     0,
     0,
     3,
     0
    ],
    "sha": "cb050c7bae3a8554413860e70b05ecd984abcee3860c668eb52698645262a344"
   },
   {
    "trigger": "session-completed",
    "filas": [
     1,
     0,
     0,
     3,
     0
    ],
    "sha": "3762eca657cdc19245df0655cf5a73791b0b9833fbbb449f0f81f2b86224e23f"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión Finalizada Exitosamente",
  "banner": "sha256:7807037a8992080f6fd23d80a34c7870e36992ffd19373e6e838d59f0c9e2bbc:953",
  "header": "sha256:4a2c74850d451f4e5ac8cf4f6b1718630524472296d6d8eb9664a1b5ddd11ab1:2074",
  "rechazos": []
 },
 "bloques_sin_untagged": {
  "history": [
   {
    "blockIds": [
     "b1"
    ],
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
        "type": "top",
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
  "settings": [],
  "trash": [],
  "blocks": [
   {
    "appliesTo": [
     "main_lift"
    ],
    "id": "b1",
    "name": "Bloque b1",
    "startedAt": "2026-11-01T00:00:00Z",
    "status": "active"
   }
  ],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     0,
     0,
     1,
     0
    ],
    "sha": "8c11dee7d02d0d48cd524cd16a6bbee88298c6f867b566a1abb5df14e8b1f114"
   },
   {
    "trigger": "session-completed",
    "filas": [
     1,
     0,
     0,
     1,
     0
    ],
    "sha": "6cf934b684eff560a6a478f1eeec700181dd13ed5da18c635fae47d32381905b"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión Finalizada Exitosamente",
  "banner": "sha256:7807037a8992080f6fd23d80a34c7870e36992ffd19373e6e838d59f0c9e2bbc:953",
  "header": "sha256:4a2c74850d451f4e5ac8cf4f6b1718630524472296d6d8eb9664a1b5ddd11ab1:2074",
  "rechazos": []
 },
 "bloques_falla_lectura": {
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
        "type": "top",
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
  "settings": [],
  "trash": [],
  "blocks": [
   {
    "appliesTo": [
     "main_lift"
    ],
    "id": "b1",
    "name": "Bloque b1",
    "startedAt": "2026-11-01T00:00:00Z",
    "status": "active"
   }
  ],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     0,
     0,
     1,
     0
    ],
    "sha": "b9a9861d587615bd915314b5ce3aae2fe24d398d790f5e6616cda2dc9cdc15db"
   },
   {
    "trigger": "session-completed",
    "filas": [
     1,
     0,
     0,
     1,
     0
    ],
    "sha": "d107c88a2a2e73477b55aca89ad761b7b47376bc3c6f025b553f998b97f4fcf0"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión Finalizada Exitosamente",
  "banner": "sha256:7807037a8992080f6fd23d80a34c7870e36992ffd19373e6e838d59f0c9e2bbc:953",
  "header": "sha256:4a2c74850d451f4e5ac8cf4f6b1718630524472296d6d8eb9664a1b5ddd11ab1:2074",
  "rechazos": []
 },
 "origen_archivada": {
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
        "type": "top",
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
    "name": "VIEJA",
    "routineId": "r-arch",
    "sessionNum": null,
    "startTime": "2026-11-29T11:15:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "routines": [
   {
    "archived": true,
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
        "type": "top",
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
    "id": "r-arch",
    "lastPerformed": "2026-11-29T12:00:00.000Z",
    "name": "VIEJA",
    "routineId": "r-arch"
   }
  ],
  "settings": [],
  "trash": [],
  "blocks": [],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     1,
     0,
     0,
     0
    ],
    "sha": "bf6e1cca3af729bbd36aaafd6ce4c7b1b757641ba5a4ba721310373e743e6e48"
   },
   {
    "trigger": "session-completed",
    "filas": [
     1,
     1,
     0,
     0,
     0
    ],
    "sha": "3d1072d028b7b6235a281ea180f3d38a6ec6880a39d3b64d9b7bced64eabf292"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:update",
   "backups:create(session-completed)",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión Finalizada Exitosamente",
  "banner": "sha256:7807037a8992080f6fd23d80a34c7870e36992ffd19373e6e838d59f0c9e2bbc:953",
  "header": "sha256:4a2c74850d451f4e5ac8cf4f6b1718630524472296d6d8eb9664a1b5ddd11ab1:2074",
  "rechazos": []
 },
 "origen_en_papelera": {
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
        "type": "top",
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
    "name": "BORRADA",
    "routineId": "r-trash",
    "sessionNum": null,
    "startTime": "2026-11-29T11:15:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   }
  ],
  "routines": [],
  "settings": [],
  "trash": [
   {
    "data": {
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
         "type": "top",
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
     "id": "r-trash",
     "lastPerformed": null,
     "name": "BORRADA",
     "routineId": "r-trash"
    },
    "deletedAt": "2026-11-29T12:00:00Z",
    "id": 1,
    "kind": "routine"
   }
  ],
  "blocks": [],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     0,
     0,
     0,
     1
    ],
    "sha": "1ac9af68669d99e747319b12b3977a2c04c7be1b2d4a7052d41224c645657541"
   },
   {
    "trigger": "session-completed",
    "filas": [
     1,
     0,
     0,
     0,
     1
    ],
    "sha": "fb3086f1bbd1f1b8ea611a2e2a2adac3b7fb431043ecda0ad74884f30d7a183e"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión Finalizada Exitosamente",
  "banner": "sha256:7807037a8992080f6fd23d80a34c7870e36992ffd19373e6e838d59f0c9e2bbc:953",
  "header": "sha256:4a2c74850d451f4e5ac8cf4f6b1718630524472296d6d8eb9664a1b5ddd11ab1:2074",
  "rechazos": []
 },
 "drive_firmado": {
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
        "type": "top",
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
  "settings": [],
  "trash": [],
  "blocks": [],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     0,
     0,
     0,
     0
    ],
    "sha": "105d5ba74fa8c6f6246c956de7c66f119915e50ee96047cd7a52d31c1f9c5da2"
   },
   {
    "trigger": "session-completed",
    "filas": [
     1,
     0,
     0,
     0,
     0
    ],
    "sha": "ad418cc13795d86fab1b6e1d185da88f5750797756b8ba1134d20d0becd2bdbd"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "backups:create(session-completed)",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn",
   "performDriveBackup"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión Finalizada Exitosamente",
  "banner": "sha256:7807037a8992080f6fd23d80a34c7870e36992ffd19373e6e838d59f0c9e2bbc:953",
  "header": "sha256:4a2c74850d451f4e5ac8cf4f6b1718630524472296d6d8eb9664a1b5ddd11ab1:2074",
  "rechazos": []
 },
 "falla_history": {
  "history": [],
  "routines": [],
  "settings": [
   {
    "key": "activeSession",
    "value": {
     "closingNotes": "",
     "contextNotes": "",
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
         "type": "top",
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
     "id": "session-1",
     "name": "LEGS",
     "phaseEnabledExIds": [],
     "routineId": null,
     "sessionNum": null,
     "startTime": "2026-11-29T11:15:00.000Z"
    }
   }
  ],
  "trash": [],
  "blocks": [],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     0,
     0,
     0,
     0
    ],
    "sha": "ceca0f54fbba6b23211f58b7e4059d1fab7bd4208f72901c4b7a3863344cbb45"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create"
  ],
  "drive": [],
  "sesionAbierta": true,
  "modalAbierto": true,
  "aviso": null,
  "banner": "(no está)",
  "header": "sha256:1be91014b95748701c2764eaad867e49e1b11bbe4cafe733d9bbd82da5844213:2135",
  "rechazos": [
   "fallo inyectado en history.create #1"
  ]
 },
 "falla_lastPerformed": {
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
        "type": "top",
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
        "type": "top",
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
    "lastPerformed": null,
    "name": "TORSO",
    "routineId": "r-torso"
   }
  ],
  "settings": [
   {
    "key": "activeSession",
    "value": {
     "closingNotes": "",
     "contextNotes": "",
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
         "type": "top",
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
     "id": "session-1",
     "name": "TORSO",
     "phaseEnabledExIds": [],
     "routineId": "r-torso",
     "sessionNum": null,
     "startTime": "2026-11-29T11:15:00.000Z"
    }
   }
  ],
  "trash": [],
  "blocks": [],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     1,
     0,
     0,
     0
    ],
    "sha": "803b1ca8a165c2aae5b97f3009cf9bebaa708050aa98a48287eac91379851bbe"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:update"
  ],
  "drive": [],
  "sesionAbierta": true,
  "modalAbierto": true,
  "aviso": null,
  "banner": "(no está)",
  "header": "sha256:1be91014b95748701c2764eaad867e49e1b11bbe4cafe733d9bbd82da5844213:2135",
  "rechazos": [
   "fallo inyectado en routines.update #1"
  ]
 },
 "falla_actualizar_plantilla": {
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
        "type": "top",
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
        "type": "top",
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
  "settings": [
   {
    "key": "activeSession",
    "value": {
     "closingNotes": "",
     "contextNotes": "",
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
         "type": "top",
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
     "id": "session-1",
     "name": "TORSO",
     "phaseEnabledExIds": [],
     "routineId": "r-torso",
     "sessionNum": null,
     "startTime": "2026-11-29T11:15:00.000Z"
    }
   }
  ],
  "trash": [],
  "blocks": [],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     1,
     0,
     0,
     0
    ],
    "sha": "322298d14d56df58b434c1717291100ba101978c9300bdec1a0e0094b9f5f903"
   },
   {
    "trigger": "pre-routine-update-from-session",
    "filas": [
     1,
     1,
     0,
     0,
     0
    ],
    "sha": "a909ed53ab91f4914a3524ea9c99d5ffe5840a50f5ebc5edee37b9e04e954a81"
   }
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
  "modalAbierto": true,
  "aviso": null,
  "banner": "(no está)",
  "header": "sha256:1be91014b95748701c2764eaad867e49e1b11bbe4cafe733d9bbd82da5844213:2135",
  "rechazos": [
   "fallo inyectado en routines.update #2"
  ]
 },
 "falla_plantilla_nueva": {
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
        "type": "top",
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
  "settings": [
   {
    "key": "activeSession",
    "value": {
     "closingNotes": "",
     "contextNotes": "",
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
         "type": "top",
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
     "id": "session-1",
     "name": "LEGS",
     "phaseEnabledExIds": [],
     "routineId": null,
     "sessionNum": null,
     "startTime": "2026-11-29T11:15:00.000Z"
    }
   }
  ],
  "trash": [],
  "blocks": [],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     0,
     0,
     0,
     0
    ],
    "sha": "1928192bb6d38b3cc2cf954527de731d44e7e06fe98468bf62522a50b3b14989"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:create"
  ],
  "drive": [],
  "sesionAbierta": true,
  "modalAbierto": true,
  "aviso": null,
  "banner": "(no está)",
  "header": "sha256:1be91014b95748701c2764eaad867e49e1b11bbe4cafe733d9bbd82da5844213:2135",
  "rechazos": [
   "fallo inyectado en routines.create #1"
  ]
 },
 "reintento_duplica": {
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
        "type": "top",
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
    "name": "TORSO",
    "routineId": "r-torso",
    "sessionNum": null,
    "startTime": "2026-11-29T11:15:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
   },
   {
    "blockIds": [],
    "completedAt": "2026-11-29T12:00:05.000Z",
    "durationSec": 2705,
    "exercises": [
     {
      "equipment": "barbell",
      "finishedAt": "2026-11-29T12:00:05.000Z",
      "id": "e1",
      "name": "Sentadilla",
      "restSeconds": 120,
      "sets": [
       {
        "completed": true,
        "id": "a",
        "reps": "5",
        "rpe": "",
        "type": "top",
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
    "historyId": "hist-1795953605000",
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
        "type": "top",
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
    "lastPerformed": "2026-11-29T12:00:05.000Z",
    "name": "TORSO",
    "routineId": "r-torso"
   }
  ],
  "settings": [],
  "trash": [],
  "blocks": [],
  "backups": [
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     1,
     0,
     0,
     0
    ],
    "sha": "ac782bfb26e872e0d30551ebbff17982549c8192f090486b7647db1b12aa85dd"
   },
   {
    "trigger": "pre-data-sprint",
    "filas": [
     1,
     1,
     0,
     0,
     0
    ],
    "sha": "3b180562062fc43affeb3aa084abc81040f7a4db4d5a9f332123385d942da28c"
   },
   {
    "trigger": "session-completed",
    "filas": [
     2,
     1,
     0,
     0,
     0
    ],
    "sha": "cc151f7b7afc8a33e96dc1525691d40dfbd24c727b2e2aad3d10f08bca63c7f1"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:update",
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:update",
   "backups:create(session-completed)",
   "backups:delete",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión Finalizada Exitosamente",
  "banner": "sha256:7807037a8992080f6fd23d80a34c7870e36992ffd19373e6e838d59f0c9e2bbc:953",
  "header": "sha256:64c645d3b50446b29fb7eb1e86094832c014b28d98523bf1c22a93208113fac1:2074",
  "rechazos": [
   "fallo inyectado en routines.update #1"
  ]
 },
 "aviso_volumen": {
  "alIniciar": [
   "sha256:ec983eaa255b76e153338867400eb9564e4973e2be06ae05a3f496fd646e1942:624"
  ],
  "alRecargar": "no aparece"
 }
};
