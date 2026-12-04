import { ObjectId } from "mongodb";

import {
  userCollection,
  type Role,
  type UserDocument,
} from "./user.model.ts";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  image: string | null;
}

const projection = {
  name: 1,
  email: 1,
  role: 1,
  image: 1,
} as const;

function toPublicUser(document: UserDocument): PublicUser {
  return {
    id: document._id.toString(),
    name: document.name,
    email: document.email,
    role: document.role,
    image: document.image ?? null,
  };
}

const listUsers = async (): Promise<PublicUser[]> => {
  const documents = await userCollection
    .find({}, { projection })
    .sort({ createdAt: 1 })
    .toArray();

  return documents.map(toPublicUser);
};

const updateRole = async (
  userId: string,
  role: Role
): Promise<PublicUser | null> => {
  if (!ObjectId.isValid(userId)) {
    return null;
  }

  const document = await userCollection.findOneAndUpdate(
    { _id: new ObjectId(userId) },
    { $set: { role, updatedAt: new Date() } },
    { returnDocument: "after", projection }
  );

  return document ? toPublicUser(document) : null;
};

export default {
  listUsers,
  updateRole,
};
