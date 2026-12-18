// Golden de la SERIE DE TIEMPO en la vista actual (TimedSetRow + TimedHoldOverlay), capturado sobre main ANTES de sacar su lógica a un hook (F1 de la zona 1).
// Capturado con tests/timedSetGolden.test.js + tests/helpers/activeSessionHarness.js (reloj falso: Date). Por estado: html / portals (huellas sha256), store (compacto), events (descanso),
// toasts, calls, vibrate, holds (claves de localStorage con tiempos relativos al inicio) y log (Wake Lock, pitido, cancelar-descanso). Debe seguir en 0 líneas de diff tras el refactor.
export default {
 "inicial": {
  "html": "sha256:c4dcfe2c1f133fc2d1e192530e4f446a0238ffeb5cb8e5eb66e0084a2ad3b2c8:50618",
  "store": {
   "id": "session",
   "name": "TIEMPO",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e-pl",
    "e-bi",
    "e-mx",
    "e-ho"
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
    }
   ]
  },
  "vibrate": 0
 },
 "inicio_cuenta": {
  "html": "sha256:9e7da233d37c63e6e6777844a4713492d109a9dbdf5e34daf5c359ead7a15602:50637",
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
  "html": "sha256:9c15c49334ed15f8c954175843ce61afb2f3a73d7a3f0f94527b5acb4babcb38:50637",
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
  "html": "sha256:ae943c6c898f9b21cc7a74581f207083724bd775df257dcd7d4dd635d09f837f:50999",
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
  "html": "sha256:c9b305175f41f2920e245f85eabbc0b715da4108e1177d89e6b18030658155d7:50999",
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
  "html": "sha256:f0df8bb808e88e315e33a6bbd7e3a3fa88c53e775b54eec0ee7091650249dd87:50999",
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
  "html": "sha256:bc53385b1878c73f0795aca0e6555ecbd1c61589a86e9e463246a1dcdddbb001:50999",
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
  "html": "sha256:566be1ca1ebbe2c1980f2d467df8961fdf10dd2e81c2848e256e36d77663b980:51000",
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
  "html": "sha256:435c1a72755343a5987e86fd3e816602feec394eb643923ff120e5918a8ce90b:51000",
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
  "html": "sha256:5e5fdbc83462cc38b40e05410bd26a967a256d90710ef6bb46370616fe56c3b6:50999",
  "store": {
   "id": "session",
   "name": "TIEMPO",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e-pl",
    "e-bi",
    "e-mx",
    "e-ho"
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
  "html": "sha256:99232fa09caedfd962c0649bfa5120c908e0d08246b0efa9e3b8d7e93a44808d:51000",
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
  "html": "sha256:61d89be21c8c0224dd2c3252e4a591edffb883de6150a783edf3fc4166d451b3:50603",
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
  "html": "sha256:de86c3fb6b8b8645ffe2494ad10f3979064efcf4a5949666630d975481a40a4c:50624",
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
  "html": "sha256:c4dcfe2c1f133fc2d1e192530e4f446a0238ffeb5cb8e5eb66e0084a2ad3b2c8:50618",
  "store": {
   "id": "session",
   "name": "TIEMPO",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e-pl",
    "e-bi",
    "e-mx",
    "e-ho"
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
  "html": "sha256:c4dcfe2c1f133fc2d1e192530e4f446a0238ffeb5cb8e5eb66e0084a2ad3b2c8:50618",
  "store": {},
  "vibrate": 0,
  "log": [
   "wake+ timedset:ironcmdr_timedset_timer_e-pl_1",
   "wake- timedset:ironcmdr_timedset_timer_e-pl_1"
  ]
 },
 "detener_desde_la_fila_pendiente": {
  "html": "sha256:a309d0a349ade840ee7d9e91cdcd96515c9f6a693c0a41f52a5db0fe83a35399:50602",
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
  "html": "sha256:c4dcfe2c1f133fc2d1e192530e4f446a0238ffeb5cb8e5eb66e0084a2ad3b2c8:50618",
  "store": {},
  "vibrate": 0
 },
 "completar_con_hold_corriendo": {
  "html": "sha256:8cc21a5391f34fd2d13e02f3078e65ea187d7f2278452271fd033e44894c19ff:50630",
  "store": {
   "id": "session",
   "name": "TIEMPO",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e-pl",
    "e-bi",
    "e-mx",
    "e-ho"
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
  "html": "sha256:ac5f6d1bf1782474c5e975bec396a34d4227521bd674529af841377446512b01:50614",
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
  "html": "sha256:b221ecebf44e5db3f3f01038001cc622e222036caaf6c857136140d0edc8721a:50642",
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
  "html": "sha256:53850912d30b08936bbcc5806ea3e5df9deda55f5059c57288affbd99a53e8de:50664",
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
  "html": "sha256:b221ecebf44e5db3f3f01038001cc622e222036caaf6c857136140d0edc8721a:50642",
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
  "html": "sha256:85a751afdd1d9ada2d40e1564d75172de5bf78ae18b4255a21235f17d3175a6e:51045",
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
  "html": "sha256:c4dcfe2c1f133fc2d1e192530e4f446a0238ffeb5cb8e5eb66e0084a2ad3b2c8:50618",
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
    "e-ho"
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
    }
   ]
  },
  "vibrate": 0
 },
 "manual_75_guardado": {
  "html": "sha256:cf2a216e157779e8bfac8b7e1ecf8fc29d25078b2d53a9696745cf5643d85db6:50624",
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
  "html": "sha256:a5437bc8528c1afea0c2690fa9d9bdaf3b0a83d9806db79b99a28abf51862a26:50701",
  "portals": "sha256:16e2e25d401c62f39340dd955057cead8032cf1089271fae8290cb9c51b96afc:5044",
  "store": {},
  "vibrate": 0
 },
 "corregido_750": {
  "html": "sha256:b35f4dd81900b3cc6a91df23a96c4cac4f67523c1448c7d44c07f13476745b25:50625",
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
  "html": "sha256:b35f4dd81900b3cc6a91df23a96c4cac4f67523c1448c7d44c07f13476745b25:50625",
  "portals": "sha256:2747e2137e32a158cd8540ab3fc524f5c3ee61f9a1153a42edb4548f4bd381c1:1574",
  "store": {},
  "vibrate": 0
 },
 "reiniciar_cancelado_no_toca_nada": {
  "html": "sha256:b35f4dd81900b3cc6a91df23a96c4cac4f67523c1448c7d44c07f13476745b25:50625",
  "store": {},
  "vibrate": 0
 },
 "reiniciar_aceptado_inicia_cuenta": {
  "html": "sha256:7421183166d52400a81db6f6863cbb7d59040aa5e960e7c458fcc071474acd61:50652",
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
  "html": "sha256:ae943c6c898f9b21cc7a74581f207083724bd775df257dcd7d4dd635d09f837f:50999",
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
    "e-ho"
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
  "html": "sha256:98de20c7152f40c557d2daf123813f85c064674ddb8f6fab7f2d8caff6d90c95:51000",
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
  "html": "sha256:f8d7e6533fd80b533f8db35c55cbdccec893a13db40728d4ddeddc9482db85aa:51000",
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
  "html": "sha256:a7ad2119200d5fb97c529001d74797ec1fc09751fb8b52588cd446f592dc9b38:51000",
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
  "html": "sha256:1958ff9c4882c3a6185967bfab8b6127e7e745be6c626a492191d4e6b2001426:51382",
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
 "objetivo_coach_45": {
  "html": "sha256:ae943c6c898f9b21cc7a74581f207083724bd775df257dcd7d4dd635d09f837f:50999",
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
    "e-ho"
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
  "html": "sha256:df6cac4fe24a6dfc10d52118a358e892b92bc20bc77d146723ec7f68562a3d28:50602",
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
  "html": "sha256:60f7f15f8868266cdf4de8e97cfbdfae28f11c205028c55d013ee1fae201acfa:50983",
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
  "html": "sha256:6d537b687463b12da39410ef14f62c76e0a083576fe0ca8bbf2645999c13ae2c:50983",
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
  "html": "sha256:dc673aecfde8008fd32117850b8f752dce478b203a264ca5b0ed2ffa5e1bf20f:50967",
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
  "html": "sha256:3ac6b4e34667b104a94ffdb10e6ad2fbbe20405f798f48a472a95341695ed921:50951",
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
  "html": "sha256:9227a28a9be36dec93988eae63f434084b390d374c14050168c6d433672e1559:57760",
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
    "e-ho"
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
  "html": "sha256:9d70c91b62ecdf4a3ef39a2508cf8e61e775723f430e969f30a7b98dadadf101:54367",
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
  "html": "sha256:6ab21c1be6f514ace01d1e2a1db75999597e0b3b028eb3ba9c315856a0fd237e:50616",
  "store": {
   "id": "session",
   "name": "TIEMPO",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e-pl",
    "e-bi",
    "e-mx",
    "e-ho"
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
    }
   ]
  },
  "vibrate": 0
 },
 "dificultad_3": {
  "html": "sha256:bac5b5a5ab3cbd838c4b2273fbbae05c95fe4a04d295b4bf7df5a438154cb2e2:50612",
  "store": {},
  "vibrate": 0
 },
 "fc_input_abierto": {
  "html": "sha256:487fa872c9ab83d077980cf6222834e008f37c2a71cbb5b90ddb6111d1b6503f:50699",
  "store": {},
  "vibrate": 0
 },
 "fc_132_guardada": {
  "html": "sha256:55f8a039ebe6474d4d8e8e66554700a35c677a258a5ed1c4085f9aa76aa8626e:50606",
  "store": {},
  "vibrate": 0
 },
 "fc_0_no_guarda": {
  "html": "sha256:55f8a039ebe6474d4d8e8e66554700a35c677a258a5ed1c4085f9aa76aa8626e:50606",
  "store": {},
  "vibrate": 0
 },
 "pendiente_en_la_serie_2": {
  "html": "sha256:6c4e17f748cb3ac41ca43c0924d238ec8a95a608b0ea5d0cc9b5242233ae754e:50602",
  "store": {
   "id": "session",
   "name": "TIEMPO",
   "routineId": null,
   "start": "+0s",
   "phase": [
    "e-pl",
    "e-bi",
    "e-mx",
    "e-ho"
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
  "html": "sha256:12bf86bf4f051b0b827cc896b195b9bd21222de87948df895e5392c8b04070ab:47234",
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
  "html": "sha256:6c4e17f748cb3ac41ca43c0924d238ec8a95a608b0ea5d0cc9b5242233ae754e:50602",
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
