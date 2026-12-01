// Golden de lo que escribe el cierre de sesión, capturado de main (098e6fd) ANTES del PR "cierre idempotente": re-baseline del de E8 con
// ids de sesión session-<ms> (para que el historyId derivado coincida) y los escenarios de doble toque y reintentos tal como se comportan HOY
// (duplican). Estado final (history, routines, settings, trash, blocks), backups (trigger, filas por tabla y sha256 del snapshot),
// secuencia de escrituras, llamadas a Drive, sesión abierta o no, rechazos no manejados y el HTML del banner/encabezado (huella sha256).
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
    "sha": "4ae1cf63c277f5c382a15babdb5be012f865b3e6c6c7425df5c85e5b042fbf71"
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
    "sha": "342c12c4539350add63ae0b6cf82766fbffdf9fc3a3208290344e6a9b71178dc"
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
    "sha": "cdfa3562e77fe818f8ecd6adc2429de0682449969720e8adae549f79aeb39ea5"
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
    "sha": "6c85dcf569d8d37b453cc155e6433d7e3b17dfd2c80847d97467d8e8331e4948"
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
    "sha": "220a45acdb346a35bd430e96cae8fef685a13e887a374e816ec8fa79d67a66d9"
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
    "sha": "af2ad4c4b7a9ccc4ffa6697f0252db4f510c12aedc029342c76fcee6eae091f3"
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
    "sha": "41e797584bed12e505301fdc5ce6c5b5a86bfa09529b0e015dbae42705b6eabf"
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
    "sha": "38ed1ef92d0aa9f8a4d1c9f677e70b8a5063b550aabbc9773dd53315129f294b"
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
    "sha": "801e79d06275ff6d57a83e87fe72688e1d856b547f50141b1b3c318dfd9c9fdb"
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
    "sha": "d33390ab9aa03a2f340096efd6edfcd18cf25205be7fd73d31bd6a3fb6fb43a5"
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
    "sha": "539e547fbd6fbaf440d71b1cc681508e7509d2a25f76555b7f8dc97c20fe3a9e"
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
    "sha": "0d6f9358b1babcbbad9e0d6fe309c5f565f5f0337fc6231461fa0efcc0099124"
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
    "sha": "3011ba6e771f2ff0685ed52206cf8a25d9f301f8372c3f7aa813aa50e45d5a93"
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
    "sha": "04687ddf397eff7c33c1919792d754ae73264a0105d84a4d9edd3d577a135fc6"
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
    "sha": "07c3a784560119574e0ddbf8ce278046e01ccd48617d535adf7082e711d122c2"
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
    "sha": "a2f7c63612282d886639cfb0ee037f76631ccd11f02e1764e51bf50f04d8919e"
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
    "sha": "668b3a639073d01e31be37a59339691f39ee423a0b8f84bf98c5ba4b05fb3dc4"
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
    "sha": "b41f165ec7e10d46050d4910530c997667a6405cde2fc8a95b3d04e482afe531"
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
    "sha": "923e177a4d59754c8375c16925b69b06ea3979fd7bed2131834739a6869ee657"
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
    "sha": "8c6ea8bc9206003647052a8a4eb9fa7ad73f55dc7df1fc8d796bff56262f411d"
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
    "sha": "0589417d38771861962dac5cf63ef6671b069055639efaf2c0d9fcd29089ae38"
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
    "sha": "88bd2f3df2b8000fad55dd3d2ea803a64d26aeb84b12754b02f72c832ca4e066"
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
    "sha": "db934f518f1a9901722e5676efe9f7e3c1d2c4d07255a6b6cd4f7da116a4267d"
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
    "sha": "ca9bf2570bfb3037105dde3beba97c08c733066bbb9b03df97f2608c6b68b0f0"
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
    "sha": "e0deef35b246a4272f1d3df3f29845a224990b6d83cce8864f57812a02006955"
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
    "sha": "b469895be6fd8b9beddaa7299cc70084f393d5eaa36732b23449eaa37bee3f07"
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
    "sha": "56f5440d98fbbac1814d35a73536a0e69b5421ceb6adf0444f16dd3bdde9dc38"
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
    "sha": "8784f1032b7bf894282f9ad05421d758c6fd68aa5e85b800bc64a49b188795c0"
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
    "sha": "f418bb41dbec89a41eb7ff79e0e35179fd809bcedc523b8dd8487ca82f398c4d"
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
    "sha": "4013442b31e8fb219861e757b00de2cefd2665dd66c257ac71658fd478a587bd"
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
    "sha": "eb59fdc2a2f21c41fcc2f29bf9df6c540a7c297e98d6938bff8791062fbb3e34"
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
    "sha": "79eef12da050d9d9c677637279818d210982107bddeef7d6d891cc5735185c92"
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
    "sha": "c93049422fd8e93c6cdfe558b96e4774c42c277e9433b8d49a1f427406ccf381"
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
    "sha": "edca91cb7808e23c34b73d8709b24bca64e8d3ded20f621838d63044ecf1e6dc"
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
    "sha": "2b90dc7fa281c4d6b3ac90c85c92decba6e0a6057e9e554f0c7d0962a1752a82"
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
    "sha": "87566aeb3f77074211dfe6304ed9fe9be0ee703364709050eb5afc2d278a8a49"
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
     "id": "session-1795953600000",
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
    "sha": "78b2b1e7f8d1cedc49c26c4c3e0ac060ab4da91b7bd4e7018f02ecdbf117f58b"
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
     "id": "session-1795953600000",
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
    "sha": "4da52e5f2d5583f63a9641e7d2b44f2eab9da5c06d09cf7a70c302ab32900093"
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
     "id": "session-1795953600000",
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
    "sha": "c0456d73c2fa323d920c8ff17b137b37d9a27b6db609da1a976d12bb682ecd92"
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
    "sha": "548058b5e3334f45b281e0836a6796e11aefa96e6c047c35a89bcd261ae41558"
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
     "id": "session-1795953600000",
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
    "sha": "51c5e7df6ce9f6e1aed4c8d3fbffe9015e76b2252cad608b910493de8b32ce3e"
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
    "sha": "2103545046bc28c75cd5f038f99ab3e5d0b05e2ac711a9c144840fabddaa48d2"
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
    "sha": "bc896ba5242172fceb9930a2cf2990c0618de73617b519e2f705912cc1353999"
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
    "sha": "6f0a9d3b3b1176eebcb40bc1dd25c8f7988c008d42e514ac22ab47e2466128b9"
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
 "doble_confirmacion": {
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
   },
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
    "sha": "b0c5efff7664ce3557f0be4c472941580f713740a9359ceebf3b73a4c982a12a"
   },
   {
    "trigger": "pre-data-sprint",
    "filas": [
     0,
     0,
     0,
     0,
     0
    ],
    "sha": "b0c5efff7664ce3557f0be4c472941580f713740a9359ceebf3b73a4c982a12a"
   },
   {
    "trigger": "session-completed",
    "filas": [
     2,
     0,
     0,
     0,
     0
    ],
    "sha": "48ccc5d641db93025f7763a600bc299a8acd42ee0979bc6fb6eec2d51f570fa7"
   },
   {
    "trigger": "session-completed",
    "filas": [
     2,
     0,
     0,
     0,
     0
    ],
    "sha": "48ccc5d641db93025f7763a600bc299a8acd42ee0979bc6fb6eec2d51f570fa7"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "backups:create(pre-data-sprint)",
   "history:create",
   "history:create",
   "backups:create(session-completed)",
   "backups:create(session-completed)",
   "backups:delete",
   "backups:delete",
   "backups:delete",
   "backups:delete",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn",
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión Finalizada Exitosamente",
  "banner": "sha256:7807037a8992080f6fd23d80a34c7870e36992ffd19373e6e838d59f0c9e2bbc:953",
  "header": "sha256:64c645d3b50446b29fb7eb1e86094832c014b28d98523bf1c22a93208113fac1:2074",
  "rechazos": []
 },
 "reintento_plantilla_nueva": {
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
   },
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
    "sha": "cd500d04afc84157366c0def52637b1178cbe04af791edb6268b744c0ca1650d"
   },
   {
    "trigger": "pre-data-sprint",
    "filas": [
     1,
     0,
     0,
     0,
     0
    ],
    "sha": "23c197b2a57f900d927430a4088efcc3c24a2e516f235b4b1638be3da1a90fe3"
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
    "sha": "46aec8708b8d62b89ad801230fa3106c63e4c810d82bd1a1c008ed0fd3964e6a"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:create",
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:create",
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
   "fallo inyectado en routines.create #1"
  ]
 },
 "reintento_actualizar_plantilla": {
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
    "sha": "5df2bad54a4f125ca8edac9c9cfd3bbba9ef1d190a29656ce0799e0ff61eae0e"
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
    "sha": "30ddd296fd34a0bd3132fa5b82e979f150137b2ff3ef6fc80e0a9d7738376265"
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
    "sha": "3c1c2874878a08fa65c23448e8e6e7e5b84a092eb1f63bd9f6c05da6361e11a4"
   },
   {
    "trigger": "pre-routine-update-from-session",
    "filas": [
     2,
     1,
     0,
     0,
     0
    ],
    "sha": "0abe9c24391b8ca296868aaf0473ca1e3a865fc36bdb1474e89272af48ec640b"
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
    "sha": "7460409df66ce6f11ec41459256fbcb9b00cff1c3194418d5b5ef03e37c736f0"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:update",
   "backups:create(pre-routine-update-from-session)",
   "routines:update",
   "backups:create(pre-data-sprint)",
   "backups:delete",
   "history:create",
   "routines:update",
   "backups:create(pre-routine-update-from-session)",
   "backups:delete",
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
   "fallo inyectado en routines.update #2"
  ]
 },
 "reintento_tras_recarga": {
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
    "sha": "76e14e376f38146d9b092736d278de6fe0de048c8a2e456544f73a5959cb1e37"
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
    "sha": "9a805c55451e004f88c21c471b68519ae3ead2a43d0b2f178402ba48e936cd9c"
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
    "sha": "708bc3e33e1dba4a15a72fd9772ab81f8f24d5565a7f519b56725e978315d65b"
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
   "isSignedIn",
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
