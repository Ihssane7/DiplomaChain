import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("DiplomaRegistryModule", (m) => {
  const diplomaRegistry = m.contract("DiplomaRegistry");

  return { diplomaRegistry };
});