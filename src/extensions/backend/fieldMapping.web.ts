import { items } from "@wix/data";

const FIELD_MAPPING_COLLECTION = "@menonkrishna1208/hubspot-integration-app/field-mapping";

interface FieldMappingRow {
  _id?: string;
  wixField: string;
  hubspotProperty: string;
  syncDirection: string;
  transform: string;
}

export const getFieldMappings = async (): Promise<FieldMappingRow[]> => {
  const result = await items.query(FIELD_MAPPING_COLLECTION).find();
  return result.items as FieldMappingRow[];
};

export const saveFieldMappings = async (
  mappings: FieldMappingRow[]
): Promise<{ success: boolean }> => {
  try {
    const existing = await items.query(FIELD_MAPPING_COLLECTION).find();
    for (const item of existing.items) {
      await items.remove(FIELD_MAPPING_COLLECTION, item._id!);
    }
    for (const mapping of mappings) {
      await items.insert(FIELD_MAPPING_COLLECTION, {
        wixField: mapping.wixField,
        hubspotProperty: mapping.hubspotProperty,
        syncDirection: mapping.syncDirection,
        transform: mapping.transform ?? "",
      });
    }
    return { success: true };
  } catch {
    console.error("[FieldMapping] Save failed");
    return { success: false };
  }
};