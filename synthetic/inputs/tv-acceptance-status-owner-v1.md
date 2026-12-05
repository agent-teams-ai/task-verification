# Operator-approved task: acceptance criteria in task details

Title: Display Acceptance Criteria and Their Verification Status in Task Details

Repository: D:\Project\agent-teams-ai

Original owner objective: I want Agent Teams to display the acceptance criteria of a task and their verification status during the task handoff process. The goal is to make it easier for the task owner to see which requirements have been completed, which remain unresolved, and which need additional evidence.

The Operator approved the following proposed mandatory criteria R1–R5:

- R1 — نمایش معیارها: نمای جزئیات تسک در زمان handoff، متن معیارهای پذیرش ثبت‌شده برای همان تسک را به‌صورت جداگانه نمایش دهد.
- R2 — وضعیت مستقل: هر معیار وضعیت قابل‌تشخیص داشته باشد: بررسی‌نشده، تأییدشده، نقض‌شده، یا نیازمند شواهد بیشتر.
- R3 — منشأ و شواهد: اگر وضعیتی توسط شخص یا ابزاری ثبت شده، رابط آن را به‌عنوان ادعای ثبت‌شده نمایش دهد و در صورت وجود، مرجع شواهد را نشان دهد؛ صرف نمایش وضعیت نباید به معنی تأیید مستقل صحت آن باشد.
- R4 — رفتار تسک‌های موجود: تسک‌هایی که معیار ساختاریافته ندارند همچنان باز شوند و به‌اشتباه «همه معیارها تأیید شده‌اند» نمایش داده نشوند.
- R5 — پایداری و تست: معیارها و وضعیت‌های ثبت‌شده پس از بستن و بازکردن مجدد نمای تسک حفظ شوند و تست‌های قطعیِ نمایش، وضعیت خالی و بازیابی داده این رفتار را پوشش دهند.

Additional Operator constraints:

1. Recorded verification statuses must not be presented as independently proven facts unless supported by appropriate evidence.
2. Criterion-level statuses must not automatically change the overall task status to `completed` or `approved`.
3. Existing tasks without structured acceptance criteria must remain compatible.
4. This task must not introduce a new approval platform, LLM judge, or automatic verification engine.
5. The final implementation scope must be reviewed against the current upstream code before development begins.

Optional, as previously proposed: a summary count by criterion status. The Operator approved mandatory R1–R5; this optional idea is not represented as a mandatory obligation or separately approved requirement.
