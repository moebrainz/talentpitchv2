// Better Auth names every framework it can work with as an optional peer. Next, React and Vitest exist in this
// workspace for the web app, so pnpm would also install them with the API and triple the size of its image.
const unusedByApi = ['next', 'react', 'react-dom', 'vitest'];

function readPackage(pkg) {
  if (pkg.name === 'better-auth') {
    for (const name of unusedByApi) {
      delete pkg.peerDependencies?.[name];
      delete pkg.peerDependenciesMeta?.[name];
    }
  }
  return pkg;
}

module.exports = { hooks: { readPackage } };
