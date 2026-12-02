# Kubernetes Visual

[🇺🇸 English](README.md) · 🇰🇭 ខ្មែរ

វគ្គសិក្សា Kubernetes ដែលមានរូបភាព និងអន្តរកម្ម ឥតគិតថ្លៃ ជា **ភាសាអង់គ្លេស និងភាសាខ្មែរ**។ គំនិតនីមួយៗជាដ្យាក្រាម isometric មានចលនា ដែលអ្នកអាចរំកិលទៅតាមជំហានៗ ជាមួយ terminal `kubectl` ក្លែងធ្វើ និងផ្លូវសិក្សាសម្រាប់ការប្រឡង **CKA**, **CKAD** និង **CKS**។

> **ជំនាន់ភាសាខ្មែរ។** ច្បាប់ចម្លងនេះជា fork របស់ [Kubernetes Visual](https://github.com/andrentfs/kubernetes-visual) ដើម (កូដ MIT, មាតិកា CC BY 4.0 សូមមើល `LICENSE` និង `LICENSE-CONTENT.md`)។ ការបកប្រែជាភាសាខ្មែរធ្វើឡើងដោយមានជំនួយពីម៉ាស៊ីន ហើយគួរតែឱ្យអ្នកនិយាយភាសាខ្មែរកំណើតពិនិត្យឡើងវិញ។

**គេហទំព័រ៖** https://thisisfeeder.github.io/kubernetes-visual/

## មាតិកាមានអ្វីខ្លះ

- **27 មេរៀន, 288 ជំហាន** ក្នុង 6 ម៉ូឌុល៖ មូលដ្ឋានគ្រឹះ, ការរត់កម្មវិធី, ប្រតិបត្តិការ, ការគ្រប់គ្រង cluster, សុវត្ថិភាព, សុវត្ថិភាពកម្រិតខ្ពស់ (CKS)។ មាតិកាផ្អែកលើ **Kubernetes v1.37** ([`data/meta.js`](data/meta.js))។
- **ដ្យាក្រាមមានចលនា៖** controller បង្កើត pod, packet ហូរតាម Service, node ដាច់, probe, rollout…
- **Terminal ក្លែងធ្វើ** ក្នុង 10 មេរៀន៖ `kubectl get/describe/logs/exec/scale/rollout…` លទ្ធផលបានមកពីដ្យាក្រាមនៃជំហាននីមួយៗ។ វាជាការក្លែងធ្វើដែលកំណត់ច្បាស់ មិនមែន cluster ពិតទេ។
- **ការប្រឡងសាកល្បង KCNA និង KCSA៖** 30 សំណួរដើមសម្រាប់ម្នាក់ៗ តាមទម្ងន់នៃកម្មវិធីសិក្សាផ្លូវការ មានម៉ោង ការពិនិត្យឡើងវិញ និងតំណឯកសារ។
- **ម៉ាស៊ីនក្លែងធ្វើ node ដាច់៖** បិទ node, ត្រឡប់ពេលវេលាថយក្រោយ, ប្តូរពេលវេលា។
- **ទំព័រ CKA, CKAD និង CKS៖** ដែន និងទម្ងន់ផ្លូវការ ([`cncf/curriculum`](https://github.com/cncf/curriculum) v1.37), ការផ្គូផ្គងសមត្ថភាពទៅមេរៀន, បញ្ជីត្រួតពិនិត្យ និងគន្លឹះប្រឡង។

## ការអភិវឌ្ឍ (Docker)

```bash
make up          # គេហទំព័រនៅ http://localhost:8082
make test        # unit tests + KM/EN parity + end-to-end (Playwright)
make pages       # បង្កើតទំព័រមេរៀនឋិតិវន្ត និង sitemap ឡើងវិញ
make down        # បញ្ឈប់អ្វីៗទាំងអស់
```

គេហទំព័រក៏អាចបើកដោយផ្ទាល់ពីថាស (`index.html`) ដោយមិនចាំបាច់មាន server ទេ។

## រចនាសម្ព័ន្ធគម្រោង

| ផ្លូវ | មាតិកា |
|---|---|
| `index.html` | រចនាសម្ព័ន្ធទំព័រ និងលំដាប់ script |
| `css/app.css`, `css/igdisco.css` | រចនាប័ទ្ម និងស្បែក IGDISCO |
| `data/` | `scenes.js` (ដ្យាក្រាមតាមជំហាន), `certs.js` (CKA/CKAD/CKS), `meta.js` |
| `i18n/` | `en.js`, `km.js` (អត្ថបទ ផ្ទុកតែភាសាដែលកំពុងប្រើ), `labels.js` (ស្លាកដ្យាក្រាម) |
| `km/lesson/`, `en/lesson/` | ទំព័រឋិតិវន្តមួយសម្រាប់មេរៀននីមួយៗ បង្កើតដោយ `scripts/gen-lesson-pages.mjs` |
| `js/` | `geometry.js`, `content.js`, `renderer.js`, `ui.js`, `quiz/`, `sim/`, `term/` |
| `tests/` | `unit/`, `e2e/`, `tools/` |

## អាជ្ញាបណ្ណ

កូដស្ថិតក្រោម [MIT](LICENSE)។ មាតិកាអប់រំ (អត្ថបទ ឈុតដ្យាក្រាម ឧទាហរណ៍ និងរូបភាព) ស្ថិតក្រោម [CC BY 4.0](LICENSE-CONTENT.md)។
Kubernetes® ជាពាណិជ្ជសញ្ញាដែលបានចុះបញ្ជីរបស់ The Linux Foundation។ គម្រោងនេះឯករាជ្យ ហើយមិនមានទំនាក់ទំនងជាមួយ CNCF ឬ The Linux Foundation ទេ។
