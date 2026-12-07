const ids = ["VariableID:35:243","VariableID:40:96","VariableID:40:64","VariableID:53:21","VariableID:59:6","VariableID:59:7","VariableID:207:21"];
const variables = await Promise.all(ids.map(async id => {
  const v = await figma.variables.getVariableByIdAsync(id);
  if (!v) return { id, missing: true };
  return { id: v.id, key: v.key, name: v.name, collection: v.variableCollectionId, type: v.resolvedType,
    scopes: v.scopes, codeSyntax: v.codeSyntax, hidden: v.hiddenFromPublishing, remote: v.remote,
    description: v.description, values: v.valuesByMode };
}));
const data = { fileKey: figma.fileKey, readAt: new Date().toISOString(), variables };

return data;