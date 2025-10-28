import { controllers } from "../app/controller/Index.controller.mjs";
import decryptRequestMiddleware from "./middleware/DecryptRequest.middleware.mjs";

export class Api {
  app;
  prefix = "/api";
  transactionController = controllers.transaction;

  constructor(app) {
    this.app = app;
  }
  // make all api public
  _expose() {
    this.transaction();
    this.send();
  }
  send(){
    this.app.post(
      this.prefix + "/send",
      [decryptRequestMiddleware],
      this.transactionController.send.bind(this.transactionController)
    ); // Send
  }
  transaction() {
    // A standard route must contain CRUDA
    this.app.post(
      this.prefix + "/transaction",
      [decryptRequestMiddleware],
      this.transactionController.create.bind(this.transactionController)
    ); // Create
    this.app.get(
      this.prefix + "/transaction",
      [],
      this.transactionController.read.bind(this.transactionController)
    ); // Read
    this.app.patch(
      this.prefix + "/transaction/:id",
      [],
      this.transactionController.update.bind(this.transactionController)
    ); // Update
    this.app.delete(
      this.prefix + "/transaction/:id",
      [],
      this.transactionController.delete.bind(this.transactionController)
    ); // Delete
    this.app.get(
      this.prefix + "/transactions",
      [],
      this.transactionController.all.bind(this.transactionController)
    ); // All
  }
}
