import { shopify } from "../shopify.server";

const NAMESPACE = "validation_app";
const KEY = "blocks";

// Helper to execute GraphQL with a given admin client
async function queryMetafield(admin) {
  try {
      const response = await admin.graphql(
        `#graphql
        query getBlockMetafield($namespace: String!, $key: String!) {
          shop {
            metafield(namespace: $namespace, key: $key) {
              value
              id
            }
          }
        }`,
        {
          variables: {
            namespace: NAMESPACE,
            key: KEY,
          },
        }
      );

      const json = await response.json();
      
      if (json.errors) {
          console.error("GraphQL Errors:", json.errors);
          return [];
      }

      const value = json.data?.shop?.metafield?.value;
      return value ? JSON.parse(value) : [];
  } catch (error) {
      console.error("Error querying metafield:", error);
      return [];
  }
}

async function setMetafield(admin, blocks) {
  try {
      const ownerId = await getShopId(admin);
      const response = await admin.graphql(
        `#graphql
        mutation metafieldsSet($metafields: [MetafieldsSetInput!]!) {
          metafieldsSet(metafields: $metafields) {
            userErrors {
              message
              field
            }
            metafields {
                id
                value
            }
          }
        }`,
        {
          variables: {
            metafields: [
                {
                    namespace: NAMESPACE,
                    key: KEY,
                    type: "json",
                    value: JSON.stringify(blocks),
                    ownerId: ownerId
                }
            ]
          },
        }
      );
      
      const json = await response.json();
      if (json.data?.metafieldsSet?.userErrors?.length > 0) {
          console.error("Metafield Set Errors:", json.data.metafieldsSet.userErrors);
      }
      return json;
  } catch (error) {
       console.error("Error setting metafield:", error);
       throw error;
  }
}

async function getShopId(admin) {
    const response = await admin.graphql(
        `#graphql
        query {
            shop {
                id
            }
        }`
    );
    const json = await response.json();
    return json.data.shop.id;
}


// --- Public Methods ---

export async function getBlocksFromAdmin(admin) {
    return await queryMetafield(admin);
}

export async function addBlock(admin, newBlock) {
    const blocks = await queryMetafield(admin);
    blocks.push(newBlock);
    await setMetafield(admin, blocks);
    return newBlock;
}

export async function updateBlock(admin, blockId, updates) {
    const blocks = await queryMetafield(admin);
    const index = blocks.findIndex(b => b.id === blockId);
    if (index === -1) return null;
    
    // Merge updates
    blocks[index] = { ...blocks[index], ...updates };
    await setMetafield(admin, blocks);
    return blocks[index];
}

export async function deleteBlock(admin, blockId) {
    let blocks = await queryMetafield(admin);
    blocks = blocks.filter(b => b.id !== blockId);
    await setMetafield(admin, blocks);
    return true;
}

export async function getBlockById(admin, blockId) {
    const blocks = await queryMetafield(admin);
    return blocks.find(b => b.id === blockId) || null;
}
