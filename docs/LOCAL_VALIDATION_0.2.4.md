# Local validation — 0.2.4-dev

Tested commit: ec188b107ec2e7823d0094fdefac0d3f5cd04728. Date: 2026-12-09.
Environment: user Windows PC, Chrome desktop, Python HTTP server(s), loopback.
CI: GitHub Actions run 48249692792 completed successfully (48 tests in suite). Local Node execution was not confirmed.

## Manual results

User-confirmed same-origin: 10/10: automatic handshake (screenshot and log), two synthetic transfers, invalid slot rejected locally, foreign-session request ignored (log), logical close from Character (log and confirmation), reopen and fresh session with count 3, logical close from Image, physical popup close, legacy manual hello, legacy transfer and expected lack of close notification.

User-confirmed cross-origin: 7/7 groups, Image http://127.0.0.1:8000, Character http://127.0.0.1:8001: automatic handshake, transfer, invalid slot, foreign session, logical close both directions and physical close, reopen/fresh session, legacy manual hello/transfer/close behavior. No functional anomaly reported. This evidence is operator confirmation, not automated browser instrumentation.

Cosmetic defect: waiting hint remained after handshake. Fixed in 0.2.5 lab UI; visual retest pending.

## Not covered

New lifecycle over Perchance HTTPS, mobile, real native Character adapter and actual Image slot mutation, large references. Prior 0.2.2 Perchance transfer is separate evidence. All browser transfers here were synthetic and acknowledged accepted, not applied.
