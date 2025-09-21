const cds = require('@sap/cds');

/**
 * 
 * @On(event = { "GetOrderName" })
 * @param {cds.Request} request - User information, tenant-specific CDS model, headers and query parameters
*/
module.exports = async function (request) {
    const { Orders } = cds.entities;

    const orderId = request.data.OrderId;

    // Orders tablosundan sadece name alanını oku
    const result = await cds.tx(request).run(

        SELECT.one.from(Orders).where({ ID: orderId })
    );

    if (!result) {
        return `Order with ID ${orderId} not found`;
    }

    return result.createdBy;
}