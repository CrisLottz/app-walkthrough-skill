# Voices (Kokoro v1.0)

54 voices run locally on the CPU, at about one second of compute per second of audio. The first letter is the language, the second the voice (`f` female, `m` male). Hear every voice of a language with `walkthrough.py samples <lang>` (WAVs in the data folder's `samples/<lang>/`).

| Language | Code | Voices |
|---|---|---|
| English (US) | `en` | **`af_heart`**, `af_bella`, `af_nicole`, `af_aoede`, `af_kore`, `af_sarah`, `af_nova`, `af_sky`, `af_alloy`, `af_jessica`, `af_river`, `am_michael`, `am_fenrir`, `am_puck`, `am_echo`, `am_eric`, `am_liam`, `am_onyx`, `am_adam`, `am_santa` |
| English (UK) | `en` | `bf_emma`, `bf_isabella`, `bf_alice`, `bf_lily`, `bm_george`, `bm_fable`, `bm_lewis`, `bm_daniel` |
| Spanish | `es` | **`ef_dora`**, `em_alex`, `em_santa` |
| French | `fr` | `ff_siwis` |
| Italian | `it` | `if_sara`, `im_nicola` |
| Portuguese (Brazil) | `pt` | `pf_dora`, `pm_alex`, `pm_santa` |
| Hindi | `hi` | `hf_alpha`, `hf_beta`, `hm_omega`, `hm_psi` |
| Japanese | `ja` | `jf_alpha`, `jf_gongitsune`, `jf_nezumi`, `jf_tebukuro`, `jm_kumo` |
| Mandarin | `zh` | `zf_xiaobei`, `zf_xiaoni`, `zf_xiaoxiao`, `zf_xiaoyi`, `zm_yunjian`, `zm_yunxi`, `zm_yunxia`, `zm_yunyang` |

- **Defaults:** `af_heart` (English) and `ef_dora` (Spanish), the voices of the first real videos. `af_heart` is the clearest English voice for long narration; `af_bella`, `am_michael` and `bf_emma` are the next ones to try.
- **Tested end to end:** English and Spanish. The other languages go through the same code, but nobody has checked their pronunciation in a full video yet.
- **Speed:** keep 1.0. When the actions are longer than the voice, lengthen the sentence instead.
- **Pronunciation:** Kokoro reads with the rules of its language. Spell out numbers and acronyms in `say`, and write foreign product names the way they sound.

The model is [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache-2.0), run through [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) (MIT).
