#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const aisles = [
  {
    key: "fruits",
    page: "fruitsAisle",
    title: "Fruits",
    banner: "Fruits & Vegetables",
    label: "FRUITS AND VEGETABLES",
  },
  {
    key: "dairy",
    page: "dairyAisle",
    title: "Dairy",
    banner: "Dairy",
    label: "DAIRY",
  },
  {
    key: "pasta",
    page: "pastaAisle",
    title: "Pasta",
    banner: "Pasta",
    label: "PASTA",
  },
  {
    key: "meats",
    page: "meatAisle",
    title: "Meats",
    banner: "Meats",
    label: "MEATS",
  },
  {
    key: "seafood",
    page: "seafoodAisle",
    title: "SeaFood",
    banner: "Seafood",
    label: "SEAFOOD",
  },
  {
    key: "candy",
    page: "candyAisle",
    title: "Candy",
    banner: "Candy",
    label: "CANDY",
  },
];

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function write(relativePath, contents) {
  const absolutePath = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
  fs.writeFileSync(absolutePath, `${contents.trim()}\n`);
}

function between(source, start, end) {
  const startIndex = source.indexOf(start);
  if (startIndex === -1) return "";
  const bodyStart = startIndex + start.length;
  const endIndex = source.indexOf(end, bodyStart);
  return endIndex === -1 ? "" : source.slice(bodyStart, endIndex);
}

function tagText(source, tagName) {
  return between(source, `<${tagName}>`, `</${tagName}>`).trim();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function parseProducts() {
  const xml = read("xml/products.xml");
  const products = [];

  for (const aisle of aisles) {
    const section = between(xml, `<${aisle.key}>`, `</${aisle.key}>`);
    const productPattern = /<([A-Za-z0-9_]+)>([\s\S]*?)<\/\1>/g;
    let match;

    while ((match = productPattern.exec(section)) !== null) {
      const [, slug, body] = match;
      if (!body.includes("<productID>")) continue;

      products.push({
        aisle: aisle.key,
        aisleLabel: aisle.label,
        slug,
        id: tagText(body, "productID"),
        name: tagText(body, "name"),
        image: tagText(body, "image"),
        weight: tagText(body, "weight"),
        price: tagText(body, "price"),
      });
    }
  }

  return products;
}

function readProductDescriptions() {
  const descriptionPath = path.join(root, "data/product-descriptions.json");
  if (fs.existsSync(descriptionPath)) {
    return JSON.parse(fs.readFileSync(descriptionPath, "utf8"));
  }

  return {};
}

function head({ title, cssPath }) {
  const themePath = cssPath.startsWith("../") ? "../css/theme.css" : "./css/theme.css";
  const iconPath = cssPath.startsWith("../") ? "../icons/favicon.svg" : "./icons/favicon.svg";
  return `
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no">
    <link rel="icon" href="${iconPath}" type="image/svg+xml">
    <link rel="stylesheet" href="https://maxcdn.bootstrapcdn.com/bootstrap/4.5.2/css/bootstrap.min.css">
    <link rel="stylesheet" href="${cssPath}">
    <link rel="stylesheet" href="${themePath}">
    <title>${escapeHtml(title)}</title>
</head>`;
}

function header(prefix) {
  return `
        <div class="row">
            <div class="header col-12">
                <div class="logo">
                    Grocery
                </div>
                <div class="cart_and_accont">
                    <a href="${prefix}shoppingCart.html" class="cart">
                        <img src="${prefix}icons/shopping-cart.svg" height="18px" width="18px" alt="">
                        <span>Cart</span>
                    </a>
                    <a href="${prefix}LoginPage.html" class="Account">
                        <img src="${prefix}icons/account.png" height="18px" width="18px" alt="">
                        <span>Account</span>
                    </a>
                </div>
            </div>
        </div>`;
}

function nav(prefix) {
  return `
        <div class="row">
            <div class="navbar col-12">
                <div class="inner-Navbar">
                    <a href="${prefix}index.html">Home</a>
                    <div class="dropdown">
                        <div class="dropbutton">Aisle</div>
                        <div class="dropdown-content">
                            <a href="${prefix}Aisles/fruitsAisle.html">Fruits and Vegetables</a>
                            <a href="${prefix}Aisles/dairyAisle.html">Dairy</a>
                            <a href="${prefix}Aisles/pastaAisle.html">Pasta</a>
                            <a href="${prefix}Aisles/meatAisle.html">Meats</a>
                            <a href="${prefix}Aisles/seafoodAisle.html">Seafood</a>
                            <a href="${prefix}Aisles/candyAisle.html">Candy</a>
                        </div>
                    </div>
                </div>
            </div>
        </div>`;
}

function footer(prefix) {
  return `
        <div class="row">
            <div class="footer">
                <div class="section">
                    <div class="title">Grocery</div>
                    <img src="${prefix}icons/shopping-bag.svg" height="158px" width="158px" alt="">
                </div>
                <div class="section">
                    <div class="member-title">Group Members</div>
                    <div class="members">
                        <ul class="member-list">
                            <li>Annika Timermanis</li>
                            <li>Phuong Anh Trinh</li>
                            <li>Osama Hussein</li>
                            <li>Axel Solano</li>
                            <li>Jahrel Stewart</li>
                            <li>Charles Antoine</li>
                        </ul>
                    </div>
                </div>
                <div class="section">
                    <div class="innerSection">
                        <div class="contact-title">Contact</div>
                        <ul class="contact-list">
                            <li>XXX-XXX-XXXX</li>
                            <li>XXXX@gmail.com</li>
                        </ul>
                    </div>
                    <a href="${prefix}BackEnd/backEnd7.html" class="backEnd" style="display:none">Back End</a>
                    <button id="logout" type="button" style="display:none">LOG OUT</button>
                </div>
            </div>
        </div>`;
}

function storeScripts(prefix, extraScripts = []) {
  return [
    `<script src="${prefix}script/staticStore.js"></script>`,
    `<script src="${prefix}script/staticSite.js"></script>`,
    ...extraScripts.map((scriptPath) => `<script src="${prefix}${scriptPath}"></script>`),
  ].join("\n    ");
}

function indexPage() {
  return `<!DOCTYPE html>
<html>
${head({ title: "Home", cssPath: "./css/index.css" })}
<body>
    <div class="container-fluid">
${header("./")}
${nav("./")}
        <div class="row">
            <div class="pictures">
                <div class="picture"></div>
            </div>
            <div class="openingMessage col-12">
                <div class="opening"><span class="one">BONJOUR</span><span class="two">/HELLO!</span></div>
                <div class="subOpening">Welcome to our online grocery store! Please create an account if you are not
                    already signed in, and lets begin shopping!</div>
            </div>
        </div>
        <div class="row">
            <div class="middle">
                <div class="middleText">
                    <pre>PLENTY AISLES TO 
CHOOSE FROM!</pre>
                </div>
                <div class="middle-container">
                    <div class="carousel" aria-label="Featured grocery aisles">
                        <div class="carousel-frame">
                            <ul class="list-container">
                                <li class="list currentSlide">
                                    <a class="slide-link" href="./Aisles/fruitsAisle.html">
                                        <div class="list-pic"><img src="./images/fruitAisle/pomegranate.jpg" alt=""></div>
                                        <div class="texts">Fruits and Vegetables</div>
                                        <div class="slide-note">Crisp produce and colorful staples</div>
                                    </a>
                                </li>
                                <li class="list">
                                    <a class="slide-link" href="./Aisles/seafoodAisle.html">
                                        <div class="list-pic"><img src="./images/seafoodAisle/lobster.jpg" alt=""></div>
                                        <div class="texts">Seafood and Fish</div>
                                        <div class="slide-note">Cold-counter picks for dinner</div>
                                    </a>
                                </li>
                                <li class="list">
                                    <a class="slide-link" href="./Aisles/candyAisle.html">
                                        <div class="list-pic"><img src="./images/candyAisle/donut.jpg" alt=""></div>
                                        <div class="texts">Candy</div>
                                        <div class="slide-note">A little sweetness for the basket</div>
                                    </a>
                                </li>
                                <li class="list">
                                    <a class="slide-link" href="./Aisles/dairyAisle.html">
                                        <div class="list-pic"><img src="./images/dairyAisle/milk1.jpg" alt=""></div>
                                        <div class="texts">Dairy</div>
                                        <div class="slide-note">Creamy basics, chilled and ready</div>
                                    </a>
                                </li>
                                <li class="list">
                                    <a class="slide-link" href="./Aisles/meatAisle.html">
                                        <div class="list-pic"><img src="./images/meatAisle/sirloin_steak.jpg" alt=""></div>
                                        <div class="texts">Meats</div>
                                        <div class="slide-note">Cuts for weeknight cooking</div>
                                    </a>
                                </li>
                                <li class="list">
                                    <a class="slide-link" href="./Aisles/pastaAisle.html">
                                        <div class="list-pic"><img src="./images/pastaAisle/penne-rigate.png" alt=""></div>
                                        <div class="texts">Pasta</div>
                                        <div class="slide-note">Pantry comfort, sauce-ready</div>
                                    </a>
                                </li>
                        </ul>
                        </div>
                        <div class="carousel-controls">
                            <button class="carousel-control carousel-prev" type="button" aria-label="Previous aisle">
                                <span aria-hidden="true">&lsaquo;</span>
                            </button>
                            <div class="carousel-dots" aria-label="Choose an aisle"></div>
                            <button class="carousel-control carousel-next" type="button" aria-label="Next aisle">
                                <span aria-hidden="true">&rsaquo;</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
${footer("./")}
    </div>
    ${storeScripts("./", ["script/carousel.js"])}
</body>
</html>`;
}

function aislePage(aisle) {
  return `<!DOCTYPE html>
<html lang="en">
${head({ title: aisle.title, cssPath: "../css/Aisle.css" })}
<body data-aisle="${aisle.key}">
    <div class="container-fluid">
${header("../")}
${nav("../")}
        <div class="row">
            <div class="Banner col-12">
                <div class="title">${escapeHtml(aisle.banner)}</div>
            </div>
        </div>
        <div class="row">
            <div class="background col-12" data-product-list>
                <div class="item loading-item">
                    <h1>Loading...</h1>
                </div>
            </div>
        </div>
${footer("../")}
    </div>
    ${storeScripts("../", ["script/aisle.js"])}
</body>
</html>`;
}

function productPage() {
  return `<!DOCTYPE html>
<html>
${head({ title: "Product", cssPath: "../css/productDescription.css" })}
<body>
    <div class="container-fluid">
${header("../")}
${nav("../")}
        <div class="row" data-product-shell>
            <div class="middle">
                <div class="directory">
                    <div class="message">Loading...</div>
                    <div class="innerAisle">GROCERY</div>
                </div>
            </div>
        </div>
${footer("../")}
    </div>
    ${storeScripts("../", ["script/productDescription.js"])}
</body>
</html>`;
}

function cartPage() {
  return `<!DOCTYPE html>
<html>
${head({ title: "Cart", cssPath: "./css/shoppingCart.css" })}
<body>
    <div class="container-fluid">
${header("./")}
${nav("./")}
        <div class="row">
            <div class="shopping-cart">
                <div class="cartTitle">Shopping Cart</div>
                <div class="information">
                    <div class="itemList"></div>
                    <div class="summary">
                        <div class="summaryMessage">Summary</div>
                        <div class="totalPrice">
                            <div class="price"><span>TOTAL</span> $0.00</div>
                            <div class="price"><span>NUMBER OF ITEMS</span> 0</div>
                            <div class="price"><span>GST</span> 5%</div>
                            <div class="price"><span>QST</span> 9.98%</div>
                        </div>
                        <div class="options">
                            <a href="./index.html" class="cart-button">Continue Shopping</a>
                            <button type="button" class="cart-button checkout-button">Proceed to Checkout</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
${footer("./")}
    </div>
    ${storeScripts("./", ["script/shoppingCart.js"])}
</body>
</html>`;
}

function backendHeader() {
  return `
    <div class="BEheader">
        <div class="logo">
            <a href="backEnd7.html">Grocery</a>
        </div>
        <a href="../index.html" class="frontEnd">Front End</a>
    </div>`;
}

function backendNav() {
  return `
        <div class="sideBar">
            <div class="NavCard">
                <a href="backEnd7.html">PRODUCTS</a>
                <a href="backEnd9.html">ACCOUNTS</a>
                <a href="backend11.html">ORDERS</a>
            </div>
        </div>`;
}

function backendScripts() {
  return `
    <script src="../script/staticStore.js"></script>
    <script src="../script/admin.js"></script>`;
}

function adminProductsPage() {
  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="icon" href="../icons/favicon.svg" type="image/svg+xml">
    <link rel="stylesheet" href="../css/backend.css">
    <link rel="stylesheet" href="../css/theme.css">
    <title>Admin</title>
</head>
<body data-admin-page="products">
${backendHeader()}
    <div class="mainGrid">
${backendNav()}
        <div class="BEmain">
            <div class="addDeleteEditbutton" style="width: 80%">
                <div class="inner-addDeleteEditbutton">
                    <a href="backEnd8.html"><img src="../icons/backEnd/plus-square.svg" alt=""> Add</a>
                </div>
                <div class="inner-addDeleteEditbutton">
                    <a href="#" data-action="edit-product"><img src="../icons/backEnd/pencil-square.svg" alt=""> Edit</a>
                </div>
                <div class="inner-addDeleteEditbutton">
                    <a href="#" data-action="delete-product"><img src="../icons/backEnd/x-square.svg" alt=""> Delete</a>
                </div>
            </div>
            <table class="tableList">
                <tr class="tableHeadings">
                    <th>ID</th>
                    <th>Image</th>
                    <th>Name</th>
                    <th>Weight</th>
                    <th>Price</th>
                    <th></th>
                </tr>
                <tbody class="tableBody"></tbody>
            </table>
        </div>
    </div>
${backendScripts()}
</body>
</html>`;
}

function adminProductFormPage() {
  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="icon" href="../icons/favicon.svg" type="image/svg+xml">
    <link rel="stylesheet" href="../css/backend.css">
    <link rel="stylesheet" href="../css/theme.css">
    <title>Admin</title>
</head>
<body data-admin-page="product-form">
${backendHeader()}
    <div class="mainGrid">
${backendNav()}
        <div class="BEmain">
            <form class="form" data-admin-form="product">
                <h1>Product Editor</h1>
                <label for="productAisle">Aisle</label>
                <select id="productAisle" name="productAisle" style="font-family: Amaranth; font-size: 15px;">
                    <option value="fruits">Fruit Aisle</option>
                    <option value="dairy">Dairy Aisle</option>
                    <option value="pasta">Pasta Aisle</option>
                    <option value="meats">Meat Aisle</option>
                    <option value="seafood">Seafood Aisle</option>
                    <option value="candy">Candy Aisle</option>
                </select>
                <label for="image" class="imagelbl">Image</label>
                <input placeholder="Enter URL or images/path.jpg" name="productImage" type="text" id="image">
                <label for="name" class="namelbl">Name</label>
                <input placeholder="Enter product Name" name="productName" type="text" id="name">
                <label for="weight" class="quantitylbl">Weight</label>
                <input placeholder="1" name="productWeight" type="number" step=".01" id="weight">
                <label for="price" class="quantitylbl">Price</label>
                <input placeholder="1" name="productPrice" type="number" step=".01" id="price">
                <input type="submit" name="productSubmit" value="Save">
            </form>
        </div>
    </div>
${backendScripts()}
</body>
</html>`;
}

function adminUsersPage() {
  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="icon" href="../icons/favicon.svg" type="image/svg+xml">
    <link rel="stylesheet" href="../css/backend.css">
    <link rel="stylesheet" href="../css/theme.css">
    <title>Admin</title>
</head>
<body data-admin-page="users">
${backendHeader()}
    <div class="mainGrid">
${backendNav()}
        <div class="BEmain">
            <div class="log">
                <div class="UserList">
                    <form>
                        <label for="sortUsers">Sort by:</label>
                        <select id="sortUsers" style="width:100px;">
                            <option value="ID">ID</option>
                            <option value="First Name">First Name</option>
                            <option value="Last Name">Last Name</option>
                        </select>
                    </form>
                    <br>
                    <br>
                    <a href="backEnd10.html"><button class="addUser p9but" type="button">Add User</button></a>
                    <ul class="list"></ul>
                </div>
            </div>
        </div>
    </div>
${backendScripts()}
</body>
</html>`;
}

function adminUserFormPage() {
  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="icon" href="../icons/favicon.svg" type="image/svg+xml">
    <link rel="stylesheet" href="../css/backend.css">
    <link rel="stylesheet" href="../css/theme.css">
    <title>Admin</title>
</head>
<body data-admin-page="user-form">
${backendHeader()}
    <div class="mainGrid">
${backendNav()}
        <div class="BEmain">
            <h1 id="p10Heading">Profile Settings</h1>
            <div class="profile-picture">
                <img src="../images/other/blank-profile.png" class="list-item-image" style="width:200px;" alt="">
                <button class="profileBut p9but" type="button">Upload Image</button>
            </div>
            <div class="userForm">
                <form data-admin-form="user">
                    <label for="fName">First Name</label>
                    <input placeholder="firstName" name="fName" id="fName" type="text">
                    <br>
                    <label for="lName">Last Name</label>
                    <input placeholder="lastName" name="lName" id="lName" type="text">
                    <br>
                    <label for="eMail">Email</label>
                    <input placeholder="someone@hotmail.com" name="eMail" id="eMail" type="text">
                    <br>
                    <label for="userPassword">Password</label>
                    <input placeholder="Enter password" name="userPassword" id="userPassword" type="password">
                    <input id="p10Save" type="submit" name="BackEndAddUser" value="Save">
                </form>
            </div>
        </div>
    </div>
${backendScripts()}
</body>
</html>`;
}

function adminOrdersPage() {
  return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="icon" href="../icons/favicon.svg" type="image/svg+xml">
    <link rel="stylesheet" href="../css/backend.css">
    <link rel="stylesheet" href="../css/theme.css">
    <title>Order List</title>
</head>
<body data-admin-page="orders">
${backendHeader()}
    <div class="mainGrid">
${backendNav()}
        <div class="BEmain">
            <div class="addDeleteEditbutton" style="width: 80%">
                <div class="inner-addDeleteEditbutton">
                    <a href="backend12.html"><img src="../icons/backEnd/plus-square.svg" alt=""> Add</a>
                </div>
                <div class="inner-addDeleteEditbutton">
                    <a href="#" data-action="edit-order"><img src="../icons/backEnd/pencil-square.svg" alt=""> Edit</a>
                </div>
                <div class="inner-addDeleteEditbutton">
                    <a href="#" data-action="delete-order"><img src="../icons/backEnd/x-square.svg" alt=""> Delete</a>
                </div>
            </div>
            <table class="tableOrderList">
                <tr class="tableHeadings">
                    <th>Order ID</th>
                    <th>Customer ID</th>
                    <th>Customer Name</th>
                    <th>Order Date</th>
                    <th>Number of items</th>
                    <th>Status</th>
                    <th></th>
                </tr>
                <tbody class="tableOrderBody"></tbody>
            </table>
        </div>
    </div>
${backendScripts()}
</body>
</html>`;
}

function adminOrderFormPage() {
  return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="icon" href="../icons/favicon.svg" type="image/svg+xml">
    <link rel="stylesheet" href="../css/backend.css">
    <link rel="stylesheet" href="../css/theme.css">
    <title>Order List</title>
</head>
<body data-admin-page="order-form">
${backendHeader()}
    <div class="mainGrid">
${backendNav()}
        <div class="BEmain">
            <form class="form" data-admin-form="order">
                <h1>Order Editor</h1>
                <label for="customerName">Customer Name:</label>
                <input type="text" name="customerName" id="customerName" placeholder="Joy Boy">
                <label for="orderDate">Order Date:</label>
                <input type="date" name="orderDate" id="orderDate" pattern="[0-9]{4}-(0[1-9]|1[012])-(0[1-9]|1[0-9]|2[0-9]|3[01])" placeholder="YYYY-MM-DD" maxlength="10">
                <label for="numberOfItems">Number of Items:</label>
                <input type="number" min="1" max="9999" name="numberItems" id="numberOfItems" placeholder="00" maxlength="2">
                <label for="orderStatus">Status</label>
                <select id="orderStatus" name="orderStatus" style="font-family: Amaranth; font-size: 15px;">
                    <option value="processed">Proccessed</option>
                    <option value="shipped">Shipped</option>
                    <option value="enroute">En Route</option>
                    <option value="arrived">Arrived</option>
                </select>
                <input type="submit" name="orderSubmit" value="Save">
            </form>
        </div>
    </div>
${backendScripts()}
</body>
</html>`;
}

const products = parseProducts();
const descriptions = readProductDescriptions();

write("data/product-descriptions.json", JSON.stringify(descriptions, null, 2));
write("index.html", indexPage());
for (const aisle of aisles) {
  write(`Aisles/${aisle.page}.html`, aislePage(aisle));
}
write("ProductDescriptions/product.html", productPage());
write("shoppingCart.html", cartPage());
write("BackEnd/backEnd7.html", adminProductsPage());
write("BackEnd/backEnd8.html", adminProductFormPage());
write("BackEnd/backEnd9.html", adminUsersPage());
write("BackEnd/backEnd10.html", adminUserFormPage());
write("BackEnd/backend11.html", adminOrdersPage());
write("BackEnd/backend12.html", adminOrderFormPage());
write(".nojekyll", "");

console.log(`Generated static site with ${products.length} catalog products.`);
