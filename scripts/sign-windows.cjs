const { execFileSync } = require("node:child_process");

exports.sign = function sign({ path: file }) {
  const {
    STT_SIGNTOOL: signTool,
    STT_SIGNING_DLIB: signingLibrary,
    STT_SIGNING_METADATA: metadataFile,
  } = process.env;

  if (!signTool || !signingLibrary || !metadataFile) {
    throw new Error(
      "Set STT_SIGNTOOL, STT_SIGNING_DLIB and STT_SIGNING_METADATA to the full " +
      "paths of the Windows SDK SignTool, Azure signing DLL and profile metadata JSON.",
    );
  }

  const options = { stdio: "inherit", windowsHide: true };
  execFileSync(signTool, [
    "sign", "/fd", "SHA256", "/tr", "http://timestamp.acs.microsoft.com",
    "/td", "SHA256", "/dlib", signingLibrary, "/dmdf", metadataFile, file,
  ], options);
  execFileSync(signTool, ["verify", "/pa", "/tw", file], options);
};
