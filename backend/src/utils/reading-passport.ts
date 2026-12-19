import type { Core } from '@strapi/strapi';
import { ApplicationError, NotFoundError, UID } from './library';
import { lockDocument } from './circulation-locks';

const noteDto = (item: any) => ({
  text: item.readingNote ?? '',
  page: item.readingPage ?? null,
  updatedAt: item.readingNoteUpdatedAt ?? null,
});

async function ownedItem(strapi: Core.Strapi, patron: any, documentId: string) {
  const item = patron && await strapi.db.query(UID.loanItem).findOne({
    where: { documentId, loan: { patron: { documentId: patron.documentId } } },
    populate: { loan: true, copy: { populate: { book: true } }, returnReceipt: true },
  });
  if (!item) throw new NotFoundError('Không tìm thấy lượt mượn của bạn');
  return item;
}

async function passportDto(strapi: Core.Strapi, patron: any, item: any) {
  const book = item.copy?.book;
  const previous = book && await strapi.db.query(UID.loanItem).findOne({
    where: {
      copy: { book: { documentId: book.documentId } },
      loan: { patron: { documentId: patron.documentId }, documentId: { $ne: item.loan.documentId } },
      $and: [
        { $or: [
          { loan: { loanedAt: { $lt: item.loan.loanedAt } } },
          { loan: { loanedAt: item.loan.loanedAt, id: { $lt: item.loan.id } } },
        ] },
        { $or: [
          { readingNote: { $notNull: true, $ne: '' } },
          { readingPage: { $notNull: true } },
        ] },
      ],
    },
    populate: { loan: true },
    orderBy: [{ loan: { loanedAt: 'desc' } }, { id: 'desc' }],
  });
  const receipt = Array.isArray(item.returnReceipt) ? item.returnReceipt[0] : item.returnReceipt;
  const returnedAt = item.returnedAt ?? receipt?.returnedAt ?? null;
  const note = noteDto(item);
  return {
    loanItemId: item.documentId,
    title: book?.title ?? 'Không xác định',
    loanedAt: item.loan.loanedAt,
    note,
    previous: previous ? {
      loanItemId: previous.documentId,
      loanedAt: previous.loan.loanedAt,
      note: noteDto(previous),
    } : null,
    // A stamp is a view of the actual return, not a new event that legacy rows must create.
    stamp: returnedAt ? {
      title: book?.title ?? 'Không xác định', loanedAt: item.loan.loanedAt, returnedAt, note,
    } : null,
  };
}

export async function readPassport(strapi: Core.Strapi, patron: any, documentId: string) {
  return { data: await passportDto(strapi, patron, await ownedItem(strapi, patron, documentId)) };
}

export async function savePassport(strapi: Core.Strapi, patron: any, documentId: string, body: any) {
  // Match the circulation writers' patron -> loan-item lock order.
  return strapi.db.transaction(async ({ trx }) => {
    await ownedItem(strapi, patron, documentId);
    await lockDocument(strapi, UID.patron, patron.documentId, trx);
    await lockDocument(strapi, UID.loanItem, documentId, trx);
    const item = await ownedItem(strapi, patron, documentId);
    if (!body || typeof body !== 'object' || Array.isArray(body) ||
        Object.keys(body).some(key => !['note', 'page'].includes(key))) {
      throw new ApplicationError('Chỉ được gửi ghi chú và số trang');
    }
    if (typeof body.note !== 'string' || body.note.length > 4000) {
      throw new ApplicationError('Ghi chú phải là văn bản, tối đa 4000 ký tự');
    }
    const page = body.page ?? null;
    if (page !== null && (!Number.isInteger(page) || page < 1 || page > 2147483647)) {
      throw new ApplicationError('Số trang phải là số nguyên dương hoặc để trống');
    }
    const text = body.note.trim() ? body.note : '';
    await strapi.db.query(UID.loanItem).update({
      where: { id: item.id },
      data: {
        readingNote: text || null,
        readingPage: page,
        readingNoteUpdatedAt: text || page !== null ? new Date().toISOString() : null,
      },
    });
    // Updating fields on the existing row cannot create a second note for this loan item.
    return readPassport(strapi, patron, documentId);
  });
}
