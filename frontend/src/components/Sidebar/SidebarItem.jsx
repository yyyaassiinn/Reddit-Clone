import { NavLink } from "react-router-dom";

function SidebarItem({ link }) {
    return (
        <NavLink to={link.path} className="sb-item">
            <link.icon className="sb-icon" />
            {link.label}
        </NavLink>
    );
}

export default SidebarItem;