const { error } = require('@sap/cds');
const cds = require('@sap/cds');
const getordername_Logic = require('./code/getordername-logic');

module.exports = async function () {

    this.before('CREATE', 'Products', async (req) => {
        req.data.productId = "PR10000001";
    });

     this.before('CREATE', 'Orders', async (req) => {
        req.data.orderId = "OR10000001";
    });

    this.on('GetOrderDetail', async (req) => {

        try {
            return getordername_Logic(req);

            // return true;
        } catch (err) {
            req.error(400, `Error ${err.message}`);
        }
    });
};
