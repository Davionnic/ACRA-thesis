# Dataset provenance

Which dataset each training run actually used, and a SHA-256 fingerprint of
the zip that was uploaded. The zips are not in git (hundreds of MB); their
fingerprints are, so a claim about which data produced a model can be
checked rather than trusted.

Verify one:

```bash
python -c "import hashlib,sys;print(hashlib.sha256(open(sys.argv[1],'rb').read()).hexdigest())" <zip>
```

## Runs

| run | dataset attached |
|---|---|
| v2 | - |
| v3 | acra-drei-v1 |
| v4 | acra-drei-v1 |
| v5 | acra-drei-v1 |
| v6 | acra-drei-v1 |
| v7 | acra-team-clean |
| v8 | acra-team-coco |
| v9 | acra-team-coco |
| v10 | acra-person-only |
| v11 | acra-drei-v2 |
| v12 | acra-drei-v2 |
| v13 | acra-drei-v2-photo-patch |
| v14 | acra-drei-v3 |
| v15 | acra-drei-v2-min8 |
| v16 | acra-drei-v3 |
| v17 | acra-drei-v3 |
| v18 | acra-drei-v3 |
| v19 | acra-drei-v3 |
| v20 | - |
| v21 | acra-team-1536-v10b |
| v22 | acra-team-1536-clean |
| v23 | acra-main-v11 |
| v24 | acra-main-v11-clean |
| v25 | acra-drei-640-fit |
| v26 | acra-drei-640-stretch |
| v27 | acra-drei-640-fit |
| v28 | acra-main-v11-clean |
| v29 | acra-drei-v3-pad |
| v30 | acra-main-v11-pad |
| v31 | acra-drei-v3-pad |
| coco-probe | acra-drei-v1 |
| coco-relabel | acra-team-clean |
| coco-patch-weak | acra-drei-v2 |

## Fingerprints

| dataset | size | sha256 |
|---|---|---|
| acra-drei-640-fit | 79 MB | `9483f247f2cd5fda4a0d8855190cee048ac23e5a413dadedd90a834b74e8c4de` |
| acra-drei-640-stretch | 93 MB | `df98eb482db1feec76eec1bcc890ad7e1bf6c8eb6021fe23d978e2e7043a0206` |
| acra-drei-v1 | 163 MB | `3238822eb0b51ece9c55b383814edd7bb9db03bc12bc26ff032dc5ff4ce028db` |
| acra-drei-v2 | 165 MB | `8fe97ff7b2e4e8e3d0a1017e605a3c98e31daf8a1b1fef85da0bb25cc30a8cc6` |
| acra-drei-v2-min8 | 165 MB | `040c7c818db273509aef0e9e5298bb10c4a40886c6c45c66ffc474cea2de129e` |
| acra-drei-v2-photo-patch | 165 MB | `91c1ebb7990bc690fd6bd8af0bd81bba6f8a0538d842fb6a481dac15b32b8b97` |
| acra-drei-v3 | 301 MB | `4724a38f99d59c9be6f5e6eef8561cd089455d495280735e979a7a76a858b98e` |
| acra-drei-v3-pad | 287 MB | `86033c6a7203902690454f7912b458e91a3b1326f895812314e1be00fda2b240` |
| acra-main-v11 | 621 MB | `92c2d34f4e4d92378a6ffd37ce2fe6a9e7622a222d1bc9ca1adb71fd43d7dd31` |
| acra-main-v11-clean | 602 MB | `3c1d5ce8439f780fe402ce2c477138bbc2d7c424f512a12614a4c676e4b6c8a3` |
| acra-main-v11-pad | 602 MB | `47b93b9a0e6d920e89a94e5ac34a1ce63508396293fd5484ca10a27362460e6d` |
| acra-person-only | 205 MB | `d51f9c4e171feb03b16b4bc00b710e626e03092679e78e0ee88aa3b4638036ad` |
| acra-team-1536-clean | (zip not on this machine) | - |
| acra-team-1536-v10b | (zip not on this machine) | - |
| acra-team-clean | 209 MB | `a5773da5cff34a6fc64ab02cfb0767b28f624f5c6fa0f301eb92d0688b66faae` |
| acra-team-coco | 209 MB | `331fd20c22b144424629c685785649fb1ef25655a1e6091798b53d298b8331e9` |
