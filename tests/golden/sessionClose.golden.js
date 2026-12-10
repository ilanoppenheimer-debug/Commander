// Golden de lo que escribe el cierre de sesión tras el PR "cierre idempotente" (ids estables por sesión, historial por historyId, una sola
// ejecución a la vez y pregunta si falla la lectura de bloques). Respecto del baseline capturado de main (098e6fd) cambian SOLO: la plantilla
// nueva (id derivado de la sesión) y el sha de su snapshot, y los escenarios de doble toque y reintento (ahora 1 fila y sin backups de más),
// más los escenarios nuevos de la lectura de bloques. Estado final (history, routines, settings, trash, blocks), backups (trigger, filas y
// sha256 del snapshot), secuencia de escrituras, Drive, sesión abierta, rechazos y HTML del banner/encabezado (huella). Datos sintéticos.
// Rotación de respaldos por tipo (7 de cierre de sesión + 7 previos a un cambio): cambia SOLO la secuencia de escrituras: 6 escenarios pierden un
// 'backups:delete' (ya no se saca el respaldo previo más viejo porque el total no cuenta) y 'reintento_actualizar_plantilla' gana dos (el grupo 'pre' se llena antes).
// PR de textos (voseo y plurales): cambian SOLO el encabezado («1 sesión» en vez de «1 sesiones»), el diálogo de bloques y el aviso de volumen (texto, misma estructura).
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
    "sha": "0f5b3f7205618c2140492376745ed02f90266b7b8cf4dacf1e2c28be84f9d975"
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
    "sha": "e534e00cdfb9d9c5fd257a341d67f5ccff3ce604e02f2174cd217783f71761c2"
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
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
    "id": "routine-1795953600000-s",
    "lastPerformed": "2026-11-29T12:00:00.000Z",
    "name": "LEGS",
    "routineId": "routine-1795953600000-s",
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
    "sha": "0f5b3f7205618c2140492376745ed02f90266b7b8cf4dacf1e2c28be84f9d975"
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
    "sha": "bb1efac23ef91ed9ea8b466cacd66a41061604a3eb18271f4d4ac127a02f05a0"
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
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
    "sha": "87d5dba7355fd8c7e5a7961c5add4316f42f1a54395f5c7faa2e88b8fe780547"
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
    "sha": "d755382d942b3b59f6adc34dbd6a5189fe80591bab259f6186c8c09e7cae507e"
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
    "sha": "b014103b9c8a9f36f51351c73a91b6a7bd90e5e6002105c120d67ee4d93d8348"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:update",
   "backups:create(pre-routine-update-from-session)",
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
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
    "sha": "365beecc4033f294135cce66022d4f4dded00c5b399063c4c25493a8ee1a77c6"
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
    "sha": "e5edf8e155457df05c059961bf007037d9c13071e72f8863f856a2d2ff7f2922"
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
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
    "sha": "ea7831240ec38df2b2512976efa373f541666cfcdd3d4176e625452a0edaa22b"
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
    "sha": "38ef71d06edb7cfea1953bed52d9efd53287699d6061e2e768e39d117404e5fb"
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
    "sha": "a56f32b11a8244a9fe0f1bdd0a16138ce170a730bfa5cd598c4bac560655aff5"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:update",
   "backups:create(pre-routine-update-from-session)",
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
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
    "sha": "9af1ceae38cc3de169b7ae55b9d8f371fc75fc32196cf0e2ff177a11b2901cf0"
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
    "sha": "9166aad1fa7d9c87d6e14e42e350e9d61e5a347c6cc1dc3dba500441c05e9ed8"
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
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
    "sha": "8fc6f0fc026b8d88cf3d4ab81abe796df280bd124e21901c6642f833e16b98f9"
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
    "sha": "9ccb3bc6c1d4390962dac619236a6b2c4b3d6ae0356b68311d0f8bcc3bbdae51"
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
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
    "sha": "f6d0bd6056395ba549803cad74f988daae73b4da10bdb418241e0019869335cf"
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
    "sha": "719b2a6b4b4912a4aa76901382df789b1252a3d6909a27d12faf9ac7ff060472"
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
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
    "sha": "f6d0bd6056395ba549803cad74f988daae73b4da10bdb418241e0019869335cf"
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
    "sha": "55b1d380050548fada1690c17da9c1b90f19cb9fca40fe22c796bff9a5668bf0"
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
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
    "sha": "f6d0bd6056395ba549803cad74f988daae73b4da10bdb418241e0019869335cf"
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
    "sha": "8646b1ae33ad6c151737d18ace862174ae2b9b44298a1d08d59d562561753602"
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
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
    "sha": "441ca3c8366a53951e63f2d869fa14dc920a4312a69a65dedd90e83ca75d8a7f"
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
    "sha": "67bee0d0461e8776a92589eab0f819f24d9f61cf4c7413b4415144548f5a2602"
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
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
    "sha": "871d99b680b022178318942004cf773fc6fddd7a355188a54233dd6bd15433e2"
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
    "sha": "41f8d881c0fffa7205a834e4dc21ddacd25d8470d5c8150a3832da8f8c2c5cc5"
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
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
    "sha": "e4bd6787953b46fda0d0e97fd76f53887fdd94993f972fbcd9c2ade0699d62d9"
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
    "sha": "18f38dd89d21e8ff071829db435498ec9b6d593129fd0d974f29cf662c3ebdfd"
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
  "rechazos": []
 },
 "dialogo_bloques": "No pude leer los bloques activosSi guardas ahora, no se asigna a ningún bloque.Guardar sin bloqueVolver",
 "bloques_falla_guardar_sin_bloque": {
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
    "sha": "e4bd6787953b46fda0d0e97fd76f53887fdd94993f972fbcd9c2ade0699d62d9"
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
    "sha": "427deae6f7d7b184965c12bf4bb4afd23489a522422535c32db67e2bdc9d99a3"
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
  "rechazos": []
 },
 "bloques_falla_volver": {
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
    "sha": "e4bd6787953b46fda0d0e97fd76f53887fdd94993f972fbcd9c2ade0699d62d9"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)"
  ],
  "drive": [],
  "sesionAbierta": true,
  "modalAbierto": true,
  "aviso": null,
  "banner": "(no está)",
  "header": "sha256:1be91014b95748701c2764eaad867e49e1b11bbe4cafe733d9bbd82da5844213:2135",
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
    "sha": "7320b865ee01143e5156f0498d3b0162a00085940aa29ae9780f73374625aefe"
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
    "sha": "5af4da8cee3eea25f683760661650491bf82d02072efe0a01c334bab580e18bf"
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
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
    "sha": "e87273dde0bb8a567a0a526dc8f56758851162bb54cefa6e5a55a904bb8af6bb"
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
    "sha": "aa26f57a348a3e21fab91de8de8a9c82ea9cd8c157c011bb0b9eae360e0830e0"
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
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
    "sha": "0f5b3f7205618c2140492376745ed02f90266b7b8cf4dacf1e2c28be84f9d975"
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
    "sha": "9d73b1569b573776ad6ffe21b6ce759d07aae0a1b0af1b9a6477d228d6bfe716"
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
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
    "sha": "0f5b3f7205618c2140492376745ed02f90266b7b8cf4dacf1e2c28be84f9d975"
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
    "sha": "c5d58e877041f04f30c7fd8067143e7bb36e9f9e3cf27ae204bcf0385d413358"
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
    "sha": "660bc19d1507f3f131e15536fbe58be080792664e5f34404cdaf2f5798811358"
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
    "sha": "8cc779430412c443f66fe8c9a56868baea139b06e8fb288d8ba77e6d8d973872"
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
    "sha": "0f5b3f7205618c2140492376745ed02f90266b7b8cf4dacf1e2c28be84f9d975"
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
 "reintento_converge": {
  "history": [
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
    "sha": "fb01252de283a4cffb6708bb7e8e33bc116bacbc6a5e26b596a6285c56d77b5e"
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
    "sha": "26b6171e63f64205e4e83c0503cb8a10fa08f513a73c7fad0d741a0d7555f03d"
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
    "sha": "fa13ee27a61c484a9fda21914fd7ed70b67bc1d22be08e7d944310883c75d080"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:update",
   "backups:create(pre-data-sprint)",
   "history:update",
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
  "rechazos": [
   "fallo inyectado en routines.update #1"
  ]
 },
 "doble_boton_deshabilitado": "true",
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
    "sha": "0f5b3f7205618c2140492376745ed02f90266b7b8cf4dacf1e2c28be84f9d975"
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
    "sha": "612fed3f2fdf02ab5b1cd3f72055d6412dbd054fb0a510dbc83332cf398e0b5e"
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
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
    "id": "routine-1795953600000-s",
    "lastPerformed": "2026-11-29T12:00:00.000Z",
    "name": "LEGS",
    "routineId": "routine-1795953600000-s",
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
    "sha": "0f5b3f7205618c2140492376745ed02f90266b7b8cf4dacf1e2c28be84f9d975"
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
    "sha": "4d52388275d3a838ffe7b6aa17a7929940ba4e762778d450523d4e24809f89da"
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
    "sha": "da828eb8feb2d71cd491a55af6fc1e3f66aff02b7fe868265c2e066e9faf0a9c"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:create",
   "backups:create(pre-data-sprint)",
   "history:update",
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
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
    "sha": "2f89eff17c4a2a31593b6d27efcec87eb0a7d4a8207c0f7ee85ce338ade3d7ab"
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
    "sha": "c533a0d1714cd60487de50a331e1c1b378e269890a218b9de34d0fe605979e22"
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
    "sha": "c533a0d1714cd60487de50a331e1c1b378e269890a218b9de34d0fe605979e22"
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
    "sha": "2c38646bcfef8f6cc6715e0dbde39d6793c44f063d49e6124745cdc200a0cbfa"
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
    "sha": "5299c9d6d6db3319ac510909279e94be90892df0e758fdd25426ca3811bbcab8"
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
   "history:update",
   "routines:update",
   "backups:create(pre-routine-update-from-session)",
   "backups:delete",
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
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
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
    "sha": "1513d1a4d42dafae543160d840a4c415d4cf6ad35ed23abcdce91096f78ba037"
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
    "sha": "522f00dcd47bdfcbccdc253561fdbd9e6c50ae32d8081cb40250b530f05752a6"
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
    "sha": "b3e4a6efc3648819d5c9a68e097ac1ef96bc77d17df7cc8ccf62072f15bbfd32"
   }
  ],
  "writes": [
   "backups:create(pre-data-sprint)",
   "history:create",
   "routines:update",
   "backups:create(pre-data-sprint)",
   "history:update",
   "routines:update",
   "backups:create(session-completed)",
   "settings:delete"
  ],
  "drive": [
   "isSignedIn",
   "isSignedIn"
  ],
  "sesionAbierta": false,
  "modalAbierto": false,
  "aviso": "Misión Finalizada Exitosamente",
  "banner": "sha256:2d18d355ae477bef6990149317d7b5ebdbb2c6e1bbb23d112e1993f0bdca798e:997",
  "header": "sha256:78965709d368f682b0ec9c4ce030a8b205faea76577b8a964115d231947c7568:2072",
  "rechazos": [
   "fallo inyectado en routines.update #1"
  ]
 },
 "aviso_volumen": {
  "alIniciar": [
   "sha256:98e61d41eefe3c83d7c1e5b0b728b757cecc610d5bb4c52f95899afc8c3eb704:624"
  ],
  "alRecargar": "no aparece"
 }
};
