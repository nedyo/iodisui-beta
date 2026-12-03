const ids = ["VariableID:35:243","VariableID:40:96","VariableID:40:64","VariableID:53:21","VariableID:59:6","VariableID:59:7","VariableID:207:21"];
const variables = await Promise.all(ids.map(async id => {
  const v = await figma.variables.getVariableByIdAsync(id);
  if (!v) return { id, missing: true };
  return { id: v.id, key: v.key, name: v.name, collection: v.variableCollectionId, type: v.resolvedType,
    scopes: v.scopes, codeSyntax: v.codeSyntax, hidden: v.hiddenFromPublishing, remote: v.remote,
    description: v.description, values: v.valuesByMode };
}));
const data = { fileKey: figma.fileKey, readAt: new Date().toISOString(), variables };

data.collections = (await figma.variables.getLocalVariableCollectionsAsync()).map(c => ({
  id: c.id, key: c.key, name: c.name, modes: c.modes, defaultModeId: c.defaultModeId, count: c.variableIds.length,
  hidden: c.hiddenFromPublishing, remote: c.remote, isExtension: c.isExtension || false
}));
const styleIds = ["S:854aad548927f690ee77e48759c613fd53800ccd,","S:4e90a4aa5b932c203a777006dd47044b51e596e5,","S:ca50362f5ef668702ad0896cfa4ebd976be4eb4c,"];
data.effects = await Promise.all(styleIds.map(async id => {
  const s = await figma.getStyleByIdAsync(id);
  if (!s || s.type !== "EFFECT") return { id, type: s?.type };
  return { id: s.id, key: s.key, name: s.name, description: s.description, remote: s.remote,
    effects: s.effects, styleBindings: s.boundVariables || {} };
}));
return data;