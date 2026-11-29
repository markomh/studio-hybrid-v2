EPIC: UI/UX Regression Remediation & Design System Compliance
Goal

Menghilangkan regresi UI/UX, meningkatkan konsistensi design system, memperbaiki hirarki informasi berdasarkan prinsip Decision Canonical dan Exception Before Summary, serta mengurangi technical debt pada layer UI.

Success Metrics

0 hardcoded typography values.
0 spacing di luar token scale.
Semua warning ditampilkan sebelum informasi detail.
Semua elemen interaktif memiliki affordance yang jelas.
100% komponen menggunakan design tokens.
STORY 1: Improve Information Hierarchy in Inspector
Description

Menyesuaikan hirarki Inspector agar risiko dan exception tampil sebelum informasi detail.

Task 1.1 - Move DPI Warning to Top of Inspector

Priority: High

Acceptance Criteria
DPI Warning tampil di bagian paling atas Inspector.
Warning terlihat tanpa perlu melakukan scroll.
Warning menggunakan styling yang konsisten dengan status preflight.
Task 1.2 - Create Document Issues Section

Priority: High

Acceptance Criteria
Seluruh warning preflight tampil dalam satu section "Document Issues".
Section berada di atas Transformasi dan properti objek.
Issue dikelompokkan berdasarkan severity.
Task 1.3 - Apply Exception Before Summary Principle

Priority: High

Acceptance Criteria
Risiko dan anomali muncul sebelum informasi normal.
Layout Inspector mengikuti prinsip Exception Before Summary.
Tidak ada warning penting yang tersembunyi setelah properti sekunder.
STORY 2: Improve Primary Decision Visibility
Description

Meningkatkan visibilitas keputusan utama yang berkaitan dengan setup dokumen.

Task 2.1 - Promote Page Setup Action

Priority: High

Acceptance Criteria
Tombol "Ubah Page Setup Dokumen" memiliki visual prominence lebih tinggi.
Tombol terlihat sebagai aksi utama ketika tidak ada objek terpilih.
Hierarki visual mendukung keputusan Trim, Bleed, dan Ukuran Halaman.
Task 2.2 - Review Inspector Decision Hierarchy

Priority: Medium

Acceptance Criteria
Primary decision memiliki visual weight tertinggi.
Secondary actions tidak bersaing dengan primary action.
Layout mengikuti prinsip One Primary Decision Per Page.
STORY 3: Design Token Compliance
Description

Menghilangkan hardcoded values dan memastikan seluruh UI mengikuti design system.

Task 3.1 - Create Missing Typography Tokens

Priority: High

Acceptance Criteria
Tambahkan token resmi untuk ukuran yang saat ini digunakan.
Token terdokumentasi dalam tokens.css.
Tidak ada kebutuhan typography yang bergantung pada px hardcoded.
Task 3.2 - Replace Hardcoded Typography Values

Priority: High

Acceptance Criteria
Seluruh text-[9px], text-[10px], text-[11px] dihapus.
Semua typography menggunakan design token.
Tidak ada nilai ukuran font hardcoded pada shell components.
Task 3.3 - Audit Typography Token Usage

Priority: Medium

Acceptance Criteria
Typography mengikuti scale yang konsisten.
Hierarki heading, body, dan caption jelas.
Tidak ada ukuran font di luar token system.
Task 3.4 - Normalize Spacing Scale

Priority: Medium

Acceptance Criteria
gap-2.5 dan gap-3.5 dihapus.
Semua spacing menggunakan spacing token resmi.
Rhythm spacing konsisten di seluruh shell UI.
STORY 4: Improve Interaction Discoverability
Description

Meningkatkan affordance pada elemen yang dapat diklik.

Task 4.1 - Add Interactive States to Preflight Badge

Priority: Medium

Acceptance Criteria
Badge memiliki hover state.
Badge memiliki focus state.
Badge memiliki cursor pointer.
Status klik dapat dikenali tanpa dokumentasi.
Task 4.2 - Increase Clickable Area

Priority: Medium

Acceptance Criteria
Seluruh badge dapat diklik.
Target klik memenuhi standar usability.
User tidak perlu menekan ikon secara presisi.
Task 4.3 - Standardize Interactive Feedback

Priority: Medium

Acceptance Criteria
Semua status interaktif memiliki feedback visual yang konsisten.
Hover, focus, dan active state tersedia pada seluruh entry point penting.
STORY 5: Design System Visual Consistency
Description

Meningkatkan kualitas visual dan konsistensi komponen.

Task 5.1 - Standardize Border Radius

Priority: Low

Acceptance Criteria
Badge menggunakan radius yang konsisten.
Header mengikuti satu bahasa visual.
Tidak ada radius arbitrer pada komponen yang setipe.
Task 5.2 - Introduce Semantic Surface Tokens

Priority: Low

Acceptance Criteria
Warna berbasis opacity diganti dengan semantic tokens jika memungkinkan.
Tersedia token surface untuk warning, info, success, dan danger.
Komponen tidak bergantung pada opacity magic values.
Task 5.3 - Design System Consistency Audit

Priority: Low

Acceptance Criteria
Audit border, shadow, radius, typography, spacing, dan icon size.
Seluruh komponen shell konsisten dengan design system.
Tidak ditemukan pelanggaran token baru.
Technical Debt Ticket
DEBT-001: Remove UI Design System Debt
Description

Membersihkan seluruh pelanggaran design token yang ditemukan selama audit.

Includes
Hardcoded typography.
Non-standard spacing values.
Radius inconsistency.
Non-semantic color usage.
Definition of Done
Seluruh pelanggaran audit ditutup.
Tidak ada hardcoded visual value yang tidak terdokumentasi.
Lolos audit Design System Compliance.