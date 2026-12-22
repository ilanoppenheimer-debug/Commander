// Golden de la SERIE DE TIEMPO en la vista actual (TimedSetRow + TimedHoldOverlay), capturado sobre main ANTES de sacar su lógica a un hook (F1 de la zona 1).
// Capturado con tests/timedSetGolden.test.js + tests/helpers/activeSessionHarness.js (reloj falso: Date). Por estado: html / portals (huellas sha256), store (compacto), events (descanso),
// toasts, calls, vibrate, holds (claves de localStorage con tiempos relativos al inicio) y log (Wake Lock, pitido, cancelar-descanso). Debe seguir en 0 líneas de diff tras el refactor.
export default {
 "inicial": {
  "html": "sha256:3bba953e3184220abd1fafe3e975c3fb7b3020cf6d883b377a97c1eafa4b2b30:64174",
  "store": {
   "id": "session",
   "name": "TIEMPO",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e-pl",
    "e-bi",
    "e-mx",
    "e-ho",
    "e-is"
   ],
   "exercises": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × · obj45s plan",
      "p2 normal × · obj45s plan",
      "p3 normal × · obj45s plan"
     ]
    },
    {
     "id": "e-bi",
     "name": "Bicicleta",
     "eq": "machine",
     "rest": 60,
     "sets": [
      "b1 normal × ·",
      "b2 normal × ·"
     ]
    },
    {
     "id": "e-mx",
     "name": "Plancha lateral",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 1,
     "sets": [
      "m1 normal × · plan"
     ]
    },
    {
     "id": "e-ho",
     "name": "Hollow hold",
     "eq": "bodyweight",
     "rest": 60,
     "sets": [
      "h1 normal × ·"
     ]
    },
    {
     "id": "e-is",
     "name": "Isométrico",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 2,
     "sets": [
      "i1 normal × · obj179s plan",
      "i2 normal × · obj180s plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "inicio_cuenta": {
  "html": "sha256:b812b3be0e78dd07fa0a4b291ee3430fc4ebe6cdfe3dead2677bd8d1b5db241b:64193",
  "portals": "sha256:5c2fb27fa196601ace0e7bd6979460e524cba23742f35edac36e7314bdb3a21c:2286",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s"
   }
  },
  "log": [
   "wake+ timedset:ironcmdr_timedset_timer_e-pl_1",
   "cancel-rest"
  ]
 },
 "cuenta_pasan_2s": {
  "html": "sha256:e140cf8e8bff7f995c01e77e64c32e038ad86ea20a058766e9eed87209ee971d:64193",
  "portals": "sha256:418d58434f75134b86d947500b13a1d88b9b7f591f3068d04b82fb4a27d2ccfc:2286",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s"
   }
  }
 },
 "corriendo_overlay_temporizador": {
  "html": "sha256:dc25c6c5eca2bf5bea54a69da65a30dbd56883b820a72e69cc63d52b4be89530:64555",
  "portals": "sha256:b52cdc0a95e1cc6911ab65ba6b2c8d039097ac6fc68a55dbfc977e6de9ec20ea:2521",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s"
   }
  }
 },
 "ajuste_mas_15": {
  "html": "sha256:46516dc74d5dce7ee3da53f6aac8cbbfcf38047891b459b5925d12d8112f9719:64555",
  "portals": "sha256:a7bbd2b3ee4d4049ae6da9bfb56dc7a0d245db660a4f550692614f3b5ab0b5ae:2563",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s",
    "adj": 15
   }
  }
 },
 "ajuste_menos_45_total_16": {
  "html": "sha256:4c33fadbaeccad1844d568cde9ab1e0056f542fd8cc99c817a25f160c3366f82:64555",
  "portals": "sha256:28ed4576454a6457120833684bd6fe736f4b284beb17afa8a0b71d6f35483684:2563",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s",
    "adj": -30
   }
  }
 },
 "ajuste_hasta_el_piso_de_5s": {
  "html": "sha256:67a7cd6c5f72ab10aae99e5f318cd3e303b8c15853ca0e6b422b244227bdb3c3:64555",
  "portals": "sha256:3af6dad1aaf48726ce6e2dad9d3a13ce314f294c9bede22a6b4aced6c91d0f8b:2449",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s",
    "adj": -40
   }
  },
  "log": [
   "beep"
  ]
 },
 "modo_cronometro": {
  "html": "sha256:c006e7f5779510979d67396ec2a800a7ec39b55c20a7451cebc428001b73fe2b:64556",
  "portals": "sha256:18775dd371d14435f9f1a362208a7fc5a23025d43975556b08b73b8620e3858f:2415",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s",
    "adj": -40
   }
  }
 },
 "modo_temporizador": {
  "html": "sha256:a6a30afdc6fdf889a76edf3baa0f7e8cb7444719fc436839c7f44dc517fe8d3e:64556",
  "portals": "sha256:30e101c6a20b6c85cace17d96272256dfa3100904c67e4bcf0f46b73f7f6acdf:2449",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s",
    "adj": -40
   }
  }
 },
 "minimizado": {
  "html": "sha256:b87b2d5840755c363a9623063024d3508420b4bc03598d5aa6739e6e31fee6df:64555",
  "store": {
   "id": "session",
   "name": "TIEMPO",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e-pl",
    "e-bi",
    "e-mx",
    "e-ho",
    "e-is"
   ],
   "exercises": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × · obj45s plan",
      "p2 normal × · obj45s plan",
      "p3 normal × · obj45s plan"
     ]
    },
    {
     "id": "e-bi",
     "name": "Bicicleta",
     "eq": "machine",
     "rest": 60,
     "sets": [
      "b1 normal × ·",
      "b2 normal × ·"
     ]
    },
    {
     "id": "e-mx",
     "name": "Plancha lateral",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 1,
     "sets": [
      "m1 normal × · plan"
     ]
    },
    {
     "id": "e-ho",
     "name": "Hollow hold",
     "eq": "bodyweight",
     "rest": 60,
     "sets": [
      "h1 normal × ·"
     ]
    },
    {
     "id": "e-is",
     "name": "Isométrico",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 2,
     "sets": [
      "i1 normal × · obj179s plan",
      "i2 normal × · obj180s plan"
     ]
    }
   ]
  },
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s"
   }
  },
  "log": [
   "wake+ timedset:ironcmdr_timedset_timer_e-pl_1"
  ]
 },
 "reabierto_tocando_la_celda": {
  "html": "sha256:66bba555519fc24308ebb142e0d9eb0e03f0f3e95452aa29569321d87ecb21fa:64556",
  "portals": "sha256:9a2fd5d1fead9dc41ccb3e4fab81899c515105b3d4b75237dbad0843b3c221dd:2449",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s",
    "adj": -40
   }
  }
 },
 "detenido_valor_pendiente": {
  "html": "sha256:fde4e177b7f320aa5591c091303a22238659a0c00461d8ab2d459cd47c8e7fed:64159",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s",
    "stop": "+23s",
    "adj": -40
   }
  },
  "log": [
   "wake- timedset:ironcmdr_timedset_timer_e-pl_1"
  ]
 },
 "confirmado_escribe_seconds": {
  "html": "sha256:ffc292caf71bca654574dd7a9b0ce31b1a9f2311d6ffa27ba3d977f2c5d0f213:64180",
  "store": {
   "changed": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × · 17s obj45s plan",
      "p2 normal × · obj45s plan",
      "p3 normal × · obj45s plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "cancelar_desde_overlay": {
  "html": "sha256:3bba953e3184220abd1fafe3e975c3fb7b3020cf6d883b377a97c1eafa4b2b30:64174",
  "store": {
   "id": "session",
   "name": "TIEMPO",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e-pl",
    "e-bi",
    "e-mx",
    "e-ho",
    "e-is"
   ],
   "exercises": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × · obj45s plan",
      "p2 normal × · obj45s plan",
      "p3 normal × · obj45s plan"
     ]
    },
    {
     "id": "e-bi",
     "name": "Bicicleta",
     "eq": "machine",
     "rest": 60,
     "sets": [
      "b1 normal × ·",
      "b2 normal × ·"
     ]
    },
    {
     "id": "e-mx",
     "name": "Plancha lateral",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 1,
     "sets": [
      "m1 normal × · plan"
     ]
    },
    {
     "id": "e-ho",
     "name": "Hollow hold",
     "eq": "bodyweight",
     "rest": 60,
     "sets": [
      "h1 normal × ·"
     ]
    },
    {
     "id": "e-is",
     "name": "Isométrico",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 2,
     "sets": [
      "i1 normal × · obj179s plan",
      "i2 normal × · obj180s plan"
     ]
    }
   ]
  },
  "vibrate": 0,
  "log": [
   "wake+ timedset:ironcmdr_timedset_timer_e-pl_1",
   "wake- timedset:ironcmdr_timedset_timer_e-pl_1"
  ]
 },
 "cancelar_desde_la_fila": {
  "html": "sha256:3bba953e3184220abd1fafe3e975c3fb7b3020cf6d883b377a97c1eafa4b2b30:64174",
  "store": {},
  "vibrate": 0,
  "log": [
   "wake+ timedset:ironcmdr_timedset_timer_e-pl_1",
   "wake- timedset:ironcmdr_timedset_timer_e-pl_1"
  ]
 },
 "detener_desde_la_fila_pendiente": {
  "html": "sha256:9e7c6d16c5833dce874681c38f828c791c29e08d3fb08a88fb57289db1e1a6b4:64158",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+7s",
    "stop": "+16s"
   }
  },
  "log": [
   "wake+ timedset:ironcmdr_timedset_timer_e-pl_1",
   "wake- timedset:ironcmdr_timedset_timer_e-pl_1"
  ]
 },
 "descartar_pendiente_vuelve_a_idle": {
  "html": "sha256:3bba953e3184220abd1fafe3e975c3fb7b3020cf6d883b377a97c1eafa4b2b30:64174",
  "store": {},
  "vibrate": 0
 },
 "completar_con_hold_corriendo": {
  "html": "sha256:5f7ddfb03d376898c5bf3f60087facf6b994021d0201d1dff30e7125a55efc7a:64186",
  "store": {
   "id": "session",
   "name": "TIEMPO",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e-pl",
    "e-bi",
    "e-mx",
    "e-ho",
    "e-is"
   ],
   "exercises": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × ✓ 5s obj45s plan",
      "p2 normal × · obj45s plan",
      "p3 normal × · obj45s plan"
     ]
    },
    {
     "id": "e-bi",
     "name": "Bicicleta",
     "eq": "machine",
     "rest": 60,
     "sets": [
      "b1 normal × ·",
      "b2 normal × ·"
     ]
    },
    {
     "id": "e-mx",
     "name": "Plancha lateral",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 1,
     "sets": [
      "m1 normal × · plan"
     ]
    },
    {
     "id": "e-ho",
     "name": "Hollow hold",
     "eq": "bodyweight",
     "rest": 60,
     "sets": [
      "h1 normal × ·"
     ]
    },
    {
     "id": "e-is",
     "name": "Isométrico",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 2,
     "sets": [
      "i1 normal × · obj179s plan",
      "i2 normal × · obj180s plan"
     ]
    }
   ]
  },
  "events": [
   {
    "seconds": 60,
    "exerciseName": "Plancha",
    "next": "Plancha · serie 2"
   }
  ],
  "vibrate": 1,
  "log": [
   "wake+ timedset:ironcmdr_timedset_timer_e-pl_1",
   "wake- timedset:ironcmdr_timedset_timer_e-pl_1"
  ]
 },
 "segundo_hold_pendiente": {
  "html": "sha256:4738f4038d3f04f996ebab31442de3756babb59df6f834d174b7f2735ece568a:64170",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_2"
  ],
  "holds": {
   "e-pl_2": {
    "start": "+12s",
    "stop": "+22s"
   }
  },
  "log": [
   "wake+ timedset:ironcmdr_timedset_timer_e-pl_2",
   "wake- timedset:ironcmdr_timedset_timer_e-pl_2"
  ]
 },
 "completar_con_valor_pendiente": {
  "html": "sha256:ebeec77a59a4c3df0797fcf0c7fdc623acf74efa7965c8f3bd0c65b3f1565a81:64198",
  "store": {
   "changed": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × ✓ 5s obj45s plan",
      "p2 normal × ✓ 5s obj45s plan",
      "p3 normal × · obj45s plan"
     ]
    }
   ]
  },
  "events": [
   {
    "seconds": 60,
    "exerciseName": "Plancha",
    "next": "Plancha · serie 3"
   }
  ],
  "vibrate": 1
 },
 "completar_sin_tiempo": {
  "html": "sha256:666b54c235e62d401f755da128509f962f93a9f7da253e8cb5c65786a70031bf:64220",
  "store": {
   "changed": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × ✓ 5s obj45s plan",
      "p2 normal × ✓ 5s obj45s plan",
      "p3 normal × ✓ obj45s plan"
     ]
    }
   ]
  },
  "events": [
   {
    "seconds": 60,
    "exerciseName": "Plancha",
    "next": "Bicicleta · serie 1"
   }
  ],
  "vibrate": 1
 },
 "desmarcar": {
  "html": "sha256:ebeec77a59a4c3df0797fcf0c7fdc623acf74efa7965c8f3bd0c65b3f1565a81:64198",
  "store": {
   "changed": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × ✓ 5s obj45s plan",
      "p2 normal × ✓ 5s obj45s plan",
      "p3 normal × · obj45s plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "hold_corriendo_no_arranca_descanso": {
  "html": "sha256:0e1bf4ee96a5917216b1398820d4cfbf30656aac7d555427ed17e42162438b2c:64601",
  "portals": "sha256:d2507923674a4bbcf6aa67b910182e74804caea515b6e174fd1bcf995600918c:2468",
  "store": {
   "changed": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × ✓ 5s obj45s plan",
      "p2 normal × ✓ 5s obj45s plan",
      "p3 normal × ✓ obj45s plan"
     ]
    }
   ]
  },
  "vibrate": 1,
  "timers": [
   "ironcmdr_timedset_timer_e-bi_1"
  ],
  "holds": {
   "e-bi_1": {
    "start": "+26s"
   }
  },
  "log": [
   "wake+ timedset:ironcmdr_timedset_timer_e-bi_1"
  ]
 },
 "pad_abierto_sin_valor": {
  "html": "sha256:3bba953e3184220abd1fafe3e975c3fb7b3020cf6d883b377a97c1eafa4b2b30:64174",
  "portals": "sha256:af29bef3be6535056e9c0dd47b2efdd9fb6cb239d23a7555d3036f2eb82300e4:5043",
  "store": {
   "id": "session",
   "name": "TIEMPO",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e-pl",
    "e-bi",
    "e-mx",
    "e-ho",
    "e-is"
   ],
   "exercises": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × · obj45s plan",
      "p2 normal × · obj45s plan",
      "p3 normal × · obj45s plan"
     ]
    },
    {
     "id": "e-bi",
     "name": "Bicicleta",
     "eq": "machine",
     "rest": 60,
     "sets": [
      "b1 normal × ·",
      "b2 normal × ·"
     ]
    },
    {
     "id": "e-mx",
     "name": "Plancha lateral",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 1,
     "sets": [
      "m1 normal × · plan"
     ]
    },
    {
     "id": "e-ho",
     "name": "Hollow hold",
     "eq": "bodyweight",
     "rest": 60,
     "sets": [
      "h1 normal × ·"
     ]
    },
    {
     "id": "e-is",
     "name": "Isométrico",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 2,
     "sets": [
      "i1 normal × · obj179s plan",
      "i2 normal × · obj180s plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "manual_75_guardado": {
  "html": "sha256:375ecdf6785e6b263dd298c3165a4a360c06b937bf7b27a4e323eb8b15885882:64180",
  "store": {
   "changed": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × · 75s obj45s plan",
      "p2 normal × · obj45s plan",
      "p3 normal × · obj45s plan"
     ]
    }
   ]
  },
  "vibrate": 2
 },
 "corregir_pad_con_valor": {
  "html": "sha256:5c03320f98a4287a2823518446612141cb104fd66a589a8f3c3b932b81b5b894:64257",
  "portals": "sha256:16e2e25d401c62f39340dd955057cead8032cf1089271fae8290cb9c51b96afc:5044",
  "store": {},
  "vibrate": 0
 },
 "corregido_750": {
  "html": "sha256:e1db774371ecab2fe3e8b621382915f079529a284d9ed5e755633370872bc8f1:64181",
  "store": {
   "changed": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × · 750s obj45s plan",
      "p2 normal × · obj45s plan",
      "p3 normal × · obj45s plan"
     ]
    }
   ]
  },
  "vibrate": 1
 },
 "reiniciar_pide_confirmacion": {
  "html": "sha256:e1db774371ecab2fe3e8b621382915f079529a284d9ed5e755633370872bc8f1:64181",
  "portals": "sha256:2747e2137e32a158cd8540ab3fc524f5c3ee61f9a1153a42edb4548f4bd381c1:1574",
  "store": {},
  "vibrate": 0
 },
 "reiniciar_cancelado_no_toca_nada": {
  "html": "sha256:e1db774371ecab2fe3e8b621382915f079529a284d9ed5e755633370872bc8f1:64181",
  "store": {},
  "vibrate": 0
 },
 "reiniciar_aceptado_inicia_cuenta": {
  "html": "sha256:04d7ad5758931a3f6f47ff92b409837c38240033e55dda848836c9fc72b4c4a1:64208",
  "portals": "sha256:5c2fb27fa196601ace0e7bd6979460e524cba23742f35edac36e7314bdb3a21c:2286",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+11s"
   }
  },
  "log": [
   "wake+ timedset:ironcmdr_timedset_timer_e-pl_1"
  ]
 },
 "corriendo_antes_del_objetivo": {
  "html": "sha256:dc25c6c5eca2bf5bea54a69da65a30dbd56883b820a72e69cc63d52b4be89530:64555",
  "portals": "sha256:b52cdc0a95e1cc6911ab65ba6b2c8d039097ac6fc68a55dbfc977e6de9ec20ea:2521",
  "store": {
   "id": "session",
   "name": "TIEMPO",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e-pl",
    "e-bi",
    "e-mx",
    "e-ho",
    "e-is"
   ],
   "exercises": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × · obj45s plan",
      "p2 normal × · obj45s plan",
      "p3 normal × · obj45s plan"
     ]
    },
    {
     "id": "e-bi",
     "name": "Bicicleta",
     "eq": "machine",
     "rest": 60,
     "sets": [
      "b1 normal × ·",
      "b2 normal × ·"
     ]
    },
    {
     "id": "e-mx",
     "name": "Plancha lateral",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 1,
     "sets": [
      "m1 normal × · plan"
     ]
    },
    {
     "id": "e-ho",
     "name": "Hollow hold",
     "eq": "bodyweight",
     "rest": 60,
     "sets": [
      "h1 normal × ·"
     ]
    },
    {
     "id": "e-is",
     "name": "Isométrico",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 2,
     "sets": [
      "i1 normal × · obj179s plan",
      "i2 normal × · obj180s plan"
     ]
    }
   ]
  },
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s"
   }
  },
  "log": [
   "wake+ timedset:ironcmdr_timedset_timer_e-pl_1"
  ]
 },
 "cerca_del_objetivo_armado": {
  "html": "sha256:7004845c609d3dc4fedf13ea95711087b59de460c715864504e31a4bcae2a9e5:64556",
  "portals": "sha256:06412839e8a60c3b2e0ec70e3fd22e7ffee9e77731cf3a7c86288e574495b783:2521",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s"
   }
  }
 },
 "cruza_el_objetivo_suena": {
  "html": "sha256:b196388c0dd00ce6cff55db7fbdf7c9035f5c382f428f1431523b22ca3326aae:64556",
  "portals": "sha256:5b1c4d0e391e791bad1f16a3f6ada07ab53bded1cb4e709344bdab41a07a3bd0:2521",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s"
   }
  }
 },
 "sigue_corriendo_sin_otro_pitido": {
  "html": "sha256:c26a7750da9660770a799f4f589df47b379ad8651edc250233c8fa4fedf3a915:64556",
  "portals": "sha256:da05b8a74f7eb228b4386bf98e8afe8cd53faf6d0921a31abc9fd525c4c6e068:2407",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s"
   }
  },
  "log": [
   "beep"
  ]
 },
 "salto_largo_no_suena": {
  "html": "sha256:707cb8eaa5716021dbea56f43a4c1e9e5706f29ffa3861dd581cc17e5394d55a:64938",
  "portals": "sha256:26d59ed2cecc7f359a09b5c64364434ac236ca4d72c320cd36bc4ddaa208d70a:4814",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1",
   "ironcmdr_timedset_timer_e-pl_2"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s"
   },
   "e-pl_2": {
    "start": "+53s"
   }
  },
  "log": [
   "wake+ timedset:ironcmdr_timedset_timer_e-pl_2"
  ]
 },
 "objetivo_179_paso_15": {
  "html": "sha256:7af86b630e51f738b810fe4f454159c751a9c207096ea109c75deddc55e372d6:64555",
  "portals": "sha256:7448287a1c36aaef380d635d475c1bf24648de037fbd47e2c73bfbb9c45dc404:2525",
  "store": {
   "id": "session",
   "name": "TIEMPO",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e-pl",
    "e-bi",
    "e-mx",
    "e-ho",
    "e-is"
   ],
   "exercises": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × · obj45s plan",
      "p2 normal × · obj45s plan",
      "p3 normal × · obj45s plan"
     ]
    },
    {
     "id": "e-bi",
     "name": "Bicicleta",
     "eq": "machine",
     "rest": 60,
     "sets": [
      "b1 normal × ·",
      "b2 normal × ·"
     ]
    },
    {
     "id": "e-mx",
     "name": "Plancha lateral",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 1,
     "sets": [
      "m1 normal × · plan"
     ]
    },
    {
     "id": "e-ho",
     "name": "Hollow hold",
     "eq": "bodyweight",
     "rest": 60,
     "sets": [
      "h1 normal × ·"
     ]
    },
    {
     "id": "e-is",
     "name": "Isométrico",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 2,
     "sets": [
      "i1 normal × · obj179s plan",
      "i2 normal × · obj180s plan"
     ]
    }
   ]
  },
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-is_1"
  ],
  "holds": {
   "e-is_1": {
    "start": "+1s"
   }
  },
  "log": [
   "wake+ timedset:ironcmdr_timedset_timer_e-is_1"
  ]
 },
 "objetivo_180_paso_1_min": {
  "html": "sha256:2e185e94be2b177c92fb3134c74a511e015fb0fd93005869367599e3dd3aa4a1:64539",
  "portals": "sha256:fa1d28a1dcf407ac1f67aa40f0ed5a729129ae0d62f8a47ab43b03be5a37ab01:2525",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-is_1",
   "ironcmdr_timedset_timer_e-is_2"
  ],
  "holds": {
   "e-is_1": {
    "start": "+1s",
    "stop": "+9s"
   },
   "e-is_2": {
    "start": "+10s"
   }
  },
  "log": [
   "wake- timedset:ironcmdr_timedset_timer_e-is_1",
   "wake+ timedset:ironcmdr_timedset_timer_e-is_2"
  ]
 },
 "segundos_fraccionarios_se_truncan": {
  "html": "sha256:222e6537714357afcb7470297223df810e5b7530dbd96987f3caf76326b00cfb:64126",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-is_1",
   "ironcmdr_timedset_timer_e-is_2",
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-is_1": {
    "start": "+1s",
    "stop": "+9s"
   },
   "e-is_2": {
    "start": "+10s",
    "stop": "+17s"
   },
   "e-pl_1": {
    "start": "+18s",
    "stop": "+31s"
   }
  },
  "log": [
   "wake- timedset:ironcmdr_timedset_timer_e-is_2",
   "wake+ timedset:ironcmdr_timedset_timer_e-pl_1",
   "wake- timedset:ironcmdr_timedset_timer_e-pl_1"
  ]
 },
 "objetivo_coach_45": {
  "html": "sha256:dc25c6c5eca2bf5bea54a69da65a30dbd56883b820a72e69cc63d52b4be89530:64555",
  "portals": "sha256:b52cdc0a95e1cc6911ab65ba6b2c8d039097ac6fc68a55dbfc977e6de9ec20ea:2521",
  "store": {
   "id": "session",
   "name": "TIEMPO",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e-pl",
    "e-bi",
    "e-mx",
    "e-ho",
    "e-is"
   ],
   "exercises": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × · obj45s plan",
      "p2 normal × · obj45s plan",
      "p3 normal × · obj45s plan"
     ]
    },
    {
     "id": "e-bi",
     "name": "Bicicleta",
     "eq": "machine",
     "rest": 60,
     "sets": [
      "b1 normal × ·",
      "b2 normal × ·"
     ]
    },
    {
     "id": "e-mx",
     "name": "Plancha lateral",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 1,
     "sets": [
      "m1 normal × · plan"
     ]
    },
    {
     "id": "e-ho",
     "name": "Hollow hold",
     "eq": "bodyweight",
     "rest": 60,
     "sets": [
      "h1 normal × ·"
     ]
    },
    {
     "id": "e-is",
     "name": "Isométrico",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 2,
     "sets": [
      "i1 normal × · obj179s plan",
      "i2 normal × · obj180s plan"
     ]
    }
   ]
  },
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s"
   }
  },
  "log": [
   "wake+ timedset:ironcmdr_timedset_timer_e-pl_1"
  ]
 },
 "cancelar_para_seguir": {
  "html": "sha256:12b30aaaed0e5d075581df533cda00962bb5b61b0dd7f8e025fcd97b15da6416:64158",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s",
    "stop": "+9s"
   }
  },
  "log": [
   "wake- timedset:ironcmdr_timedset_timer_e-pl_1"
  ]
 },
 "objetivo_historial_600_paso_1_min": {
  "html": "sha256:c85e920acf02a61c1426385ef41aa4f4123b0bc672651c9caed1ddeb7fa953e6:64539",
  "portals": "sha256:54bd302678bb52ac9173ecc1e180326ec58e4eb3acbde92b59c9dd90f60d4f13:2468",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-bi_1",
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s",
    "stop": "+9s"
   },
   "e-bi_1": {
    "start": "+10s"
   }
  },
  "log": [
   "wake+ timedset:ironcmdr_timedset_timer_e-bi_1"
  ]
 },
 "historial_mas_1_min": {
  "html": "sha256:7fa800a1b2863b0e79ac6f48ac4e6a63c38c8233be42859ed7c0166e913eaf4b:64539",
  "portals": "sha256:f540267bf1c376a5cc2adf078c34d9875ad1c072ae928270d1533bd89e125102:2513",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-bi_1",
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s",
    "stop": "+9s"
   },
   "e-bi_1": {
    "start": "+10s",
    "adj": 60
   }
  }
 },
 "maximo_sin_objetivo_cronometro": {
  "html": "sha256:ab82fc80dbdee8f2f4d0f1706b3502f266771b75102c41bf26d1506f389c492d:64523",
  "portals": "sha256:bf7902656ed1757634df97b3e54b2b620aeb7b3f59bc86ecb87722a8ee32cd81:2125",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-bi_1",
   "ironcmdr_timedset_timer_e-mx_1",
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s",
    "stop": "+9s"
   },
   "e-bi_1": {
    "start": "+10s",
    "stop": "+18s",
    "adj": 60
   },
   "e-mx_1": {
    "start": "+19s"
   }
  },
  "log": [
   "wake- timedset:ironcmdr_timedset_timer_e-bi_1",
   "wake+ timedset:ironcmdr_timedset_timer_e-mx_1"
  ]
 },
 "objetivo_por_defecto_30": {
  "html": "sha256:8db4bb3df8f56a184743281d4e61cd40c61974eb2654251abd33b089691f64fa:64507",
  "portals": "sha256:529bb7ee2157d946adbfa36cbefc29c8e05c89f7b4d83472b47869ed9b2cad57:2467",
  "store": {},
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-bi_1",
   "ironcmdr_timedset_timer_e-ho_1",
   "ironcmdr_timedset_timer_e-mx_1",
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s",
    "stop": "+9s"
   },
   "e-bi_1": {
    "start": "+10s",
    "stop": "+18s",
    "adj": 60
   },
   "e-mx_1": {
    "start": "+19s",
    "stop": "+26s"
   },
   "e-ho_1": {
    "start": "+27s"
   }
  },
  "log": [
   "wake- timedset:ironcmdr_timedset_timer_e-mx_1",
   "wake+ timedset:ironcmdr_timedset_timer_e-ho_1"
  ]
 },
 "restaurados": {
  "html": "sha256:95adee9c2989b52ed334325b2723de7a4226f287d6318420f2c981bfa3403b63:71316",
  "portals": "sha256:987e72ea2b773cb08d60b4ef3ba19b0472f3e9d8045689e8fcfc3438124a3c2b:4849",
  "store": {
   "id": "session",
   "name": "TIEMPO",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e-pl",
    "e-bi",
    "e-mx",
    "e-ho",
    "e-is"
   ],
   "exercises": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × · obj45s plan",
      "p2 normal × · obj45s plan",
      "p3 normal × · obj45s plan",
      " normal × · obj45s"
     ]
    },
    {
     "id": "e-bi",
     "name": "Bicicleta",
     "eq": "machine",
     "rest": 60,
     "sets": [
      "b1 normal × ·",
      "b2 normal × ·",
      " normal × ·"
     ]
    },
    {
     "id": "e-mx",
     "name": "Plancha lateral",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 1,
     "sets": [
      "m1 normal × · plan"
     ]
    },
    {
     "id": "e-ho",
     "name": "Hollow hold",
     "eq": "bodyweight",
     "rest": 60,
     "sets": [
      "h1 normal × ·"
     ]
    },
    {
     "id": "e-is",
     "name": "Isométrico",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 2,
     "sets": [
      "i1 normal × · obj179s plan",
      "i2 normal × · obj180s plan"
     ]
    }
   ]
  },
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-bi_1",
   "ironcmdr_timedset_timer_e-pl_1",
   "ironcmdr_timedset_timer_e-pl_2",
   "ironcmdr_timedset_timer_e-pl_3"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+-20s",
    "adj": 15
   },
   "e-pl_2": {
    "start": "+-30s",
    "stop": "+-5s"
   },
   "e-pl_3": {
    "start": "+-2s"
   },
   "e-bi_1": {
    "start": "+-50s"
   }
  },
  "log": [
   "wake- timedset:ironcmdr_timedset_timer_e-pl_1",
   "wake- timedset:ironcmdr_timedset_timer_e-pl_2",
   "wake- timedset:ironcmdr_timedset_timer_e-pl_3",
   "wake+ timedset:ironcmdr_timedset_timer_e-pl_1",
   "wake+ timedset:ironcmdr_timedset_timer_e-pl_3",
   "wake- timedset:ironcmdr_timedset_timer_e-bi_1",
   "wake- timedset:ironcmdr_timedset_timer_e-bi_2",
   "wake+ timedset:ironcmdr_timedset_timer_e-bi_1"
  ]
 },
 "mas_serie_remonta_y_sigue_minimizado": {
  "html": "sha256:5341638493b80e61308116cb4dd4b23eecf8aa80d37af396847f88a5497231b0:67923",
  "store": {
   "changed": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × · obj45s plan",
      "p2 normal × · obj45s plan",
      "p3 normal × · obj45s plan",
      " normal × · obj45s"
     ]
    }
   ]
  },
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s"
   }
  },
  "log": [
   "wake- timedset:ironcmdr_timedset_timer_e-pl_1",
   "wake- timedset:ironcmdr_timedset_timer_e-pl_2",
   "wake- timedset:ironcmdr_timedset_timer_e-pl_3",
   "wake+ timedset:ironcmdr_timedset_timer_e-pl_1"
  ]
 },
 "dificultad_2": {
  "html": "sha256:6ee6ca1982060590443ef72174385ca0cb8e6ff0d1b445583d77cc3810f53309:64172",
  "store": {
   "id": "session",
   "name": "TIEMPO",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e-pl",
    "e-bi",
    "e-mx",
    "e-ho",
    "e-is"
   ],
   "exercises": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × · obj45s plan",
      "p2 normal × · obj45s plan",
      "p3 normal × · obj45s plan"
     ]
    },
    {
     "id": "e-bi",
     "name": "Bicicleta",
     "eq": "machine",
     "rest": 60,
     "sets": [
      "b1 normal × ·",
      "b2 normal × ·"
     ]
    },
    {
     "id": "e-mx",
     "name": "Plancha lateral",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 1,
     "sets": [
      "m1 normal × · plan"
     ]
    },
    {
     "id": "e-ho",
     "name": "Hollow hold",
     "eq": "bodyweight",
     "rest": 60,
     "sets": [
      "h1 normal × ·"
     ]
    },
    {
     "id": "e-is",
     "name": "Isométrico",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 2,
     "sets": [
      "i1 normal × · obj179s plan",
      "i2 normal × · obj180s plan"
     ]
    }
   ]
  },
  "vibrate": 0
 },
 "dificultad_3": {
  "html": "sha256:f637d0abdb4321140fa325d79a57b0039d988dda6b09a57cb5c27dd4a1ead8ab:64168",
  "store": {},
  "vibrate": 0
 },
 "fc_input_abierto": {
  "html": "sha256:07b7b71adde74868df030fb99d7b73fc27048c3069a2be1f217f72f4e9fafa09:64255",
  "store": {},
  "vibrate": 0
 },
 "fc_132_guardada": {
  "html": "sha256:3313ce1c9cc0d4a296d22d199c414699f4cafe77a7109f918fe8c5f6cf8cd62c:64162",
  "store": {},
  "vibrate": 0
 },
 "fc_0_no_guarda": {
  "html": "sha256:3313ce1c9cc0d4a296d22d199c414699f4cafe77a7109f918fe8c5f6cf8cd62c:64162",
  "store": {},
  "vibrate": 0
 },
 "pendiente_en_la_serie_2": {
  "html": "sha256:2ad9a933d44cd96caf190038712a208e502194a124791958fa9bda4daa8f1204:64158",
  "store": {
   "id": "session",
   "name": "TIEMPO",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e-pl",
    "e-bi",
    "e-mx",
    "e-ho",
    "e-is"
   ],
   "exercises": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × · obj45s plan",
      "p2 normal × · obj45s plan",
      "p3 normal × · obj45s plan"
     ]
    },
    {
     "id": "e-bi",
     "name": "Bicicleta",
     "eq": "machine",
     "rest": 60,
     "sets": [
      "b1 normal × ·",
      "b2 normal × ·"
     ]
    },
    {
     "id": "e-mx",
     "name": "Plancha lateral",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 1,
     "sets": [
      "m1 normal × · plan"
     ]
    },
    {
     "id": "e-ho",
     "name": "Hollow hold",
     "eq": "bodyweight",
     "rest": 60,
     "sets": [
      "h1 normal × ·"
     ]
    },
    {
     "id": "e-is",
     "name": "Isométrico",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 2,
     "sets": [
      "i1 normal × · obj179s plan",
      "i2 normal × · obj180s plan"
     ]
    }
   ]
  },
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_2"
  ],
  "holds": {
   "e-pl_2": {
    "start": "+1s",
    "stop": "+10s"
   }
  },
  "log": [
   "wake+ timedset:ironcmdr_timedset_timer_e-pl_2",
   "wake- timedset:ironcmdr_timedset_timer_e-pl_2"
  ]
 },
 "borrar_serie_1_la_clave_baja_a_la_1": {
  "html": "sha256:655dc30ec12fcbeb8ed871a1e0a0c009f43a22a3affeb864cdb5ae4f32935441:60790",
  "store": {
   "changed": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p2 normal × · obj45s plan",
      "p3 normal × · obj45s plan"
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
  "timers": [
   "ironcmdr_timedset_timer_e-pl_1"
  ],
  "holds": {
   "e-pl_1": {
    "start": "+1s",
    "stop": "+10s"
   }
  },
  "log": [
   "wake- timedset:ironcmdr_timedset_timer_e-pl_1",
   "wake- timedset:ironcmdr_timedset_timer_e-pl_2",
   "wake- timedset:ironcmdr_timedset_timer_e-pl_3"
  ]
 },
 "deshacer_la_clave_vuelve_a_la_2": {
  "html": "sha256:2ad9a933d44cd96caf190038712a208e502194a124791958fa9bda4daa8f1204:64158",
  "store": {
   "changed": [
    {
     "id": "e-pl",
     "name": "Plancha",
     "eq": "bodyweight",
     "rest": 60,
     "plan": 3,
     "sets": [
      "p1 normal × · obj45s plan",
      "p2 normal × · obj45s plan",
      "p3 normal × · obj45s plan"
     ]
    }
   ]
  },
  "vibrate": 0,
  "timers": [
   "ironcmdr_timedset_timer_e-pl_2"
  ],
  "holds": {
   "e-pl_2": {
    "start": "+1s",
    "stop": "+10s"
   }
  },
  "log": [
   "wake- timedset:ironcmdr_timedset_timer_e-pl_1",
   "wake- timedset:ironcmdr_timedset_timer_e-pl_2"
  ]
 }
};
