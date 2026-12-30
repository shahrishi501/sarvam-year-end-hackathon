import type { Request, Response } from "express";
import createHttpError from "http-errors";
import type { ValidatedLocals } from "../../middleware/validate.middleware.js";
import { sendSuccess } from "../../utils/api-response.js";
import type * as schemas from "./transactions.schema.js";
import type { TransactionsService } from "./transactions.service.js";

function owner(req: Request) {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  if (!req.business || req.business.ownerId !== req.user.id)
    throw createHttpError(403, "Business access denied");
  return req.business;
}

export class TransactionsController {
  constructor(private readonly service: TransactionsService) {}

  createDrafts = async (
    req: Request,
    res: Response<unknown, ValidatedLocals<typeof schemas.createValidation>>,
  ): Promise<void> => {
    const { body } = res.locals.validated;
    const data = await this.service.createDrafts(owner(req), body.transcript);
    sendSuccess(res, 201, "Transaction drafts created", data);
  };

  listDrafts = async (req: Request, res: Response): Promise<void> => {
    const data = await this.service.listDrafts(owner(req).id);
    sendSuccess(res, 200, "Pending transaction drafts retrieved", data);
  };

  voiceUpdate = async (
    req: Request,
    res: Response<unknown, ValidatedLocals<typeof schemas.voiceValidation>>,
  ): Promise<void> => {
    const { params, body } = res.locals.validated;
    const data = await this.service.voiceUpdate(
      owner(req),
      params.draftId,
      body.transcript,
      body.version,
    );
    sendSuccess(res, 200, "Transaction draft updated", data);
  };

  correctDraft = async (
    req: Request,
    res: Response<unknown, ValidatedLocals<typeof schemas.draftValidation>>,
  ): Promise<void> => {
    const { params, body } = res.locals.validated;
    const data = await this.service.correctDraft(
      owner(req).id,
      params.draftId,
      body,
    );
    sendSuccess(res, 200, "Transaction draft corrected", data);
  };

  approve = async (
    req: Request,
    res: Response<unknown, ValidatedLocals<typeof schemas.actionValidation>>,
  ): Promise<void> => {
    const { params, body } = res.locals.validated;
    const data = await this.service.approve(
      owner(req).id,
      params.draftId,
      body?.version,
    );
    sendSuccess(res, 200, "Transaction approved", data);
  };

  discard = async (
    req: Request,
    res: Response<unknown, ValidatedLocals<typeof schemas.actionValidation>>,
  ): Promise<void> => {
    const { params, body } = res.locals.validated;
    const data = await this.service.discard(
      owner(req).id,
      params.draftId,
      body?.version,
    );
    sendSuccess(res, 200, "Transaction draft discarded", data);
  };

  summary = async (
    req: Request,
    res: Response<unknown, ValidatedLocals<typeof schemas.listValidation>>,
  ): Promise<void> => {
    const { query } = res.locals.validated;
    const data = await this.service.summary(owner(req).id, query);
    sendSuccess(res, 200, "Transaction summary retrieved", data);
  };

  list = async (
    req: Request,
    res: Response<unknown, ValidatedLocals<typeof schemas.listValidation>>,
  ): Promise<void> => {
    const { query } = res.locals.validated;
    const data = await this.service.list(owner(req).id, query);
    sendSuccess(res, 200, "Transactions retrieved", data);
  };

  correct = async (
    req: Request,
    res: Response<
      unknown,
      ValidatedLocals<typeof schemas.transactionValidation>
    >,
  ): Promise<void> => {
    const { params, body } = res.locals.validated;
    const data = await this.service.correct(
      owner(req).id,
      params.transactionId,
      body,
    );
    sendSuccess(res, 200, "Transaction corrected", data);
  };
}
