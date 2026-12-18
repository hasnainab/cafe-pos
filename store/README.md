# Spill The Tea Windows Store build

Reserve Spill The Tea Business Hub in the café's verified Company account. Copy the three values from Product identity. Keep the assigned Publisher (CN=...) distinct from PublisherDisplayName.

On Windows x64 with Node 22+ and the Windows SDK, run from the repository root with the actual values replacing the placeholders.

```powershell
.\store\build.ps1 -IdentityName 'NAME' -Publisher 'CN=ASSIGNED-ID' -PublisherDisplayName 'VERIFIED DISPLAY NAME' -Version '1.0.0.0'
```

The script downloads the official x64 Electron runtime, checks its SHA-256, stages only the desktop client, packs the unsigned MSIX and checks unpacking. Increment the third version field on updates. Upload only to the intended Partner Center submission. Install the Store-signed build for testing. Never distribute the unsigned file to staff.

For certification, explain that runFullTrust supports an Electron desktop process using Windows printer queues for café receipts, kitchen tickets and cup labels. The register needs an internet connection. Provide a dedicated reviewer account with simulated orders and no access to real café data before submission.

Keep the submission unpublished until the owner approves distribution. Direct-link visibility allows anyone with the link to download. Review access controls before choosing an audience.

On the café device reselect printer queues and test each output, then restart the app and check saved settings. Verify a test sale and reprint in a test environment before replacing the live till.
