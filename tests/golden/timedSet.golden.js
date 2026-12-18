// Golden de la SERIE DE TIEMPO en la vista actual (TimedSetRow + TimedHoldOverlay), capturado sobre main ANTES de sacar su lógica a un hook (F1 de la zona 1).
// Capturado con tests/timedSetGolden.test.js + tests/helpers/activeSessionHarness.js (reloj falso: Date). Por estado: html / portals (huellas sha256), store (compacto), events (descanso),
// toasts, calls, vibrate, holds (claves de localStorage con tiempos relativos al inicio) y log (Wake Lock, pitido, cancelar-descanso). Debe seguir en 0 líneas de diff tras el refactor.
export default {
 "inicial": {
  "html": "sha256:e1871988f19355ade4adb5014341cff33a0ac2c2d11f34d9487a7630b7eef813:64199",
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
  "html": "sha256:3a7ac34d625282e8c3eede4222a111a34b545f4861bac996af950294d09f741c:64218",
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
  "html": "sha256:c1717bd5a602b61e07fc8cefc473d8864e27efb4f834b67551fc3f7a4fe0bba1:64218",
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
  "html": "sha256:905684b3d0f9c98e00cdf99fae528cfc8894e1e62c4ee980bcb1138e67f05fac:64580",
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
  "html": "sha256:87522df0e083f5bac31726ca4a8ce390d2c46b3c8cfeb25feb05511ed5ce974d:64580",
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
  "html": "sha256:d128776a70c64d7b11dcba9f093e5f364cad5f3985058bcb57a4d40ad30f6368:64580",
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
  "html": "sha256:ed7241111c004f4f27e34d8e6a64b2d7d36c9c9131e1003500d851fb8e2643e7:64580",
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
  "html": "sha256:ea85bc73441691533f8852df6c2e78dd1f4e737996dbab524534f78a7064df3c:64581",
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
  "html": "sha256:f805b5e297da5204e20020dab8e73f49e2b1c52371ef06cdce23efd1d305e944:64581",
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
  "html": "sha256:95283fbb6bbdfc567d21c5a99dfaf1e8de2a3860bda6eb693952a1ef081c987d:64580",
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
  "html": "sha256:a0e391fb82704b5183619a2eeb76aaa5e050ea4daf59c726d53c0968d0825606:64581",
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
  "html": "sha256:ddc8b84129a328257a5dc6c59d3a85581c0a75ce3eb3d7fba92aac470ee4e5aa:64184",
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
  "html": "sha256:a131d3e48cf4184621aea8052fdd361a0355e1026b8723533eb2cbb7a2cda637:64205",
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
  "html": "sha256:e1871988f19355ade4adb5014341cff33a0ac2c2d11f34d9487a7630b7eef813:64199",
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
  "html": "sha256:e1871988f19355ade4adb5014341cff33a0ac2c2d11f34d9487a7630b7eef813:64199",
  "store": {},
  "vibrate": 0,
  "log": [
   "wake+ timedset:ironcmdr_timedset_timer_e-pl_1",
   "wake- timedset:ironcmdr_timedset_timer_e-pl_1"
  ]
 },
 "detener_desde_la_fila_pendiente": {
  "html": "sha256:8892646594c845d847b1c944c3d1dd7430f50c43aef894f2aa7bc6d8dcccafd8:64183",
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
  "html": "sha256:e1871988f19355ade4adb5014341cff33a0ac2c2d11f34d9487a7630b7eef813:64199",
  "store": {},
  "vibrate": 0
 },
 "completar_con_hold_corriendo": {
  "html": "sha256:73b9be4e5ad487efcde7f0180e53004d2118e49f6c90f33d83483b4e71f47d3e:64211",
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
  "html": "sha256:6a5d1bfe85cc756d77828e8aca3fe59268e53bef1949a9bc25b035d5494a6096:64195",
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
  "html": "sha256:b0ca1e6898c69489b2d29694622f609586d66d8c3576fb942bbafc4b540142be:64223",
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
  "html": "sha256:c8377334cf1c83f8153ba596d77f067763e9dcb2bf88f501a771f1b551e46e92:64245",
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
  "html": "sha256:b0ca1e6898c69489b2d29694622f609586d66d8c3576fb942bbafc4b540142be:64223",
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
  "html": "sha256:093326e1c8f31bf829de030e693f2087840f1d53acb09dc60712bb0c382ca39e:64626",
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
  "html": "sha256:e1871988f19355ade4adb5014341cff33a0ac2c2d11f34d9487a7630b7eef813:64199",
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
  "html": "sha256:082e9b514292f8158aa2d9bdbd7f5ee2c4d9d4e71201dc84ab0f924f2bab74dc:64205",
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
  "html": "sha256:0add5856d4e89d6ca2f5a6724394235f4f4fb16e96680c2d08a58d009d591fe8:64282",
  "portals": "sha256:16e2e25d401c62f39340dd955057cead8032cf1089271fae8290cb9c51b96afc:5044",
  "store": {},
  "vibrate": 0
 },
 "corregido_750": {
  "html": "sha256:ceef4dc36a1668d415d9b20171d8d740420b673b2825c70e7852263219d80e05:64206",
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
  "html": "sha256:ceef4dc36a1668d415d9b20171d8d740420b673b2825c70e7852263219d80e05:64206",
  "portals": "sha256:2747e2137e32a158cd8540ab3fc524f5c3ee61f9a1153a42edb4548f4bd381c1:1574",
  "store": {},
  "vibrate": 0
 },
 "reiniciar_cancelado_no_toca_nada": {
  "html": "sha256:ceef4dc36a1668d415d9b20171d8d740420b673b2825c70e7852263219d80e05:64206",
  "store": {},
  "vibrate": 0
 },
 "reiniciar_aceptado_inicia_cuenta": {
  "html": "sha256:b4b9a0a49e2b6291d6b98c01143d12b9cc85c170023d77f3d176b4e001549eec:64233",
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
  "html": "sha256:905684b3d0f9c98e00cdf99fae528cfc8894e1e62c4ee980bcb1138e67f05fac:64580",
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
  "html": "sha256:1137767aa8c0e56c94e0b85be53aa510861f5a4a9610020922068dc94872c96e:64581",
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
  "html": "sha256:f44ef051ee028335d3a16aad0b188dbe9a4124a6540bdc58de29af21b5ff2916:64581",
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
  "html": "sha256:ceac07d21d9d9089e9bed080b185cd958a2204e384b52ba0d3b63767c248d49d:64581",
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
  "html": "sha256:a1b82182084e74e45dd23a4d2fb209f2cb2eec4eaf4c0431a6b734ed247132a3:64963",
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
  "html": "sha256:96c24e2ccd3352b1f7d46e42f734cba7689ee19ae2e3bbe6fffa7d3ab2a8cd26:64580",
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
  "html": "sha256:9636704425735ae7e049f0b447c6f2599ceff3c7e011cf2f052a35265a6d6dc4:64564",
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
  "html": "sha256:016f7f01a390ee7b556542b1e8c182157a65fbec4e0267aa2a28729d7695e615:64151",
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
  "html": "sha256:905684b3d0f9c98e00cdf99fae528cfc8894e1e62c4ee980bcb1138e67f05fac:64580",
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
  "html": "sha256:fa3609116e1ccc0c90da1d428e6fbd9b3a6fedd7dac72ebbf8f7de67d658277d:64183",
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
  "html": "sha256:48a1e1855065d7b32bc6c4e6d13b924644e782c3df282142e74eb1b767a7af46:64564",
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
  "html": "sha256:c9a3134be6974af4d8cb39a64a063eb9e61aafcbd32099d4f877650ca1c4a582:64564",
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
  "html": "sha256:b03bc20b2038d31bb59787fadece80bb90f45e7037017150eef430eaf05aa54e:64548",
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
  "html": "sha256:ab9b0018b31a3fc67fed6b8f258cc3e8bca8eeebd9e05552acc321641dcb04da:64532",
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
  "html": "sha256:280b143fc770303a4a8a626721694099bbde667d85d900d524cae38bfcf60987:71341",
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
  "html": "sha256:76fd183756b1de4562b89d484a4dcbae94309035c245472ef2284b47cbffc42e:67948",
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
  "html": "sha256:e8e33684be1233ecdf6cd2fccb6d95ab75a6a14d90fb8826f615423bd7eb6835:64197",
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
  "html": "sha256:e8bdcab6074508dc03d0f48e4ee0f3669adf50be24ff5b31637221375fcc2b39:64193",
  "store": {},
  "vibrate": 0
 },
 "fc_input_abierto": {
  "html": "sha256:20e01a9801c9bd389cb1d4159d6b58990c9633721004a679f47f0037e1848908:64280",
  "store": {},
  "vibrate": 0
 },
 "fc_132_guardada": {
  "html": "sha256:eeb860d81ad01aa726cc4c768d8363c7e30e634f24c5185a157367ecd4f15461:64187",
  "store": {},
  "vibrate": 0
 },
 "fc_0_no_guarda": {
  "html": "sha256:eeb860d81ad01aa726cc4c768d8363c7e30e634f24c5185a157367ecd4f15461:64187",
  "store": {},
  "vibrate": 0
 },
 "pendiente_en_la_serie_2": {
  "html": "sha256:0f0d565ec6a98308ab6a911ed6198d6f12951bb44a0e33fdcbcccce84f06423b:64183",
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
  "html": "sha256:89d3e9e744a8e56377abd810713df5f795a5221b05cde303fcd023d06f305232:60815",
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
  "html": "sha256:0f0d565ec6a98308ab6a911ed6198d6f12951bb44a0e33fdcbcccce84f06423b:64183",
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
